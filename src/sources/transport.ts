import { lookup } from "node:dns";
import { get } from "node:https";
import { BlockList, isIP } from "node:net";
import { Readable } from "node:stream";
import { SourceError } from "./contract.ts";

const maxBytes = 1024 * 1024;

export async function readJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new SourceError("invalid_response");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    bytes += chunk.value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new SourceError("invalid_response");
    }
    chunks.push(chunk.value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new SourceError("invalid_response");
  }
}

// Only global unicast answers are eligible. Treat special-purpose ranges
// conservatively, including embedded IPv4 and transition mechanisms.
// Node also compares IPv4 addresses as IPv4-mapped IPv6. Keep the families
// separate so excluding ::/3 does not reject every public IPv4 address.
const excluded = { ipv4: new BlockList(), ipv6: new BlockList() };
for (const cidr of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
  "::/3",
  "4000::/2",
  "8000::/1",
  "2001::/23",
  "2001:db8::/32",
  "2002::/16",
  "3fff::/20",
]) {
  const [ip, bits] = cidr.split("/");
  const family = isIP(ip) === 6 ? "ipv6" : "ipv4";
  excluded[family].addSubnet(ip, Number(bits), family);
}

export function publicAnswers(addresses: string[]) {
  return (
    addresses.length > 0 &&
    addresses.every((ip) => {
      const family = isIP(ip);
      if (family === 4) return !excluded.ipv4.check(ip, "ipv4");
      return family === 6 && !excluded.ipv6.check(ip, "ipv6");
    })
  );
}

// Use the validated answer directly in the TLS connection, retaining hostname
// verification. Never reuse a socket or follow redirects to a different host.
export function requestStackExchange(url: URL, init: RequestInit) {
  return request("https://api.stackexchange.com", url, init);
}
export function requestGitHub(url: URL, init: RequestInit) {
  return request("https://api.github.com", url, init);
}
async function request(origin: string, url: URL, init: RequestInit) {
  if (url.origin !== origin || url.username || url.password)
    throw new SourceError("invalid_response");
  return new Promise<Response>((resolve, reject) => {
    get(
      url,
      {
        agent: false,
        signal: init.signal ?? undefined,
        headers: {
          ...Object.fromEntries(new Headers(init.headers)),
          "accept-encoding": "gzip, deflate",
        },
        lookup(host, options, done) {
          lookup(host, { all: true, order: "ipv4first" }, (err, records) => {
            if (err) return done(err, "", 0);
            if (!publicAnswers(records.map((r) => r.address)))
              return done(new SourceError("invalid_response"), "", 0);
            if (options.all) done(null, records);
            else done(null, records[0].address, records[0].family);
          });
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const coding = res.headers["content-encoding"]?.toLowerCase();
        if (
          status < 200 ||
          status > 599 ||
          (status >= 300 && status < 400) ||
          (coding && !["gzip", "deflate", "identity"].includes(coding))
        ) {
          res.destroy();
          reject(new SourceError("invalid_response"));
          return;
        }
        const headers = new Headers();
        for (const name of [
          "content-type",
          "retry-after",
          "link",
          "x-ratelimit-remaining",
          "x-ratelimit-reset",
        ] as const) {
          const value = res.headers[name];
          if (value)
            headers.set(name, Array.isArray(value) ? value.join(", ") : value);
        }
        if (status !== 200 && status !== 400) {
          res.destroy();
          resolve(new Response(null, { status, headers }));
          return;
        }
        const body = Readable.toWeb(res) as ReadableStream<
          Uint8Array<ArrayBuffer>
        >;
        resolve(
          new Response(
            coding === "gzip" || coding === "deflate"
              ? body.pipeThrough(new DecompressionStream(coding))
              : body,
            { status, headers },
          ),
        );
      },
    ).on("error", reject);
  });
}
