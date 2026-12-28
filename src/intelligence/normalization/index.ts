import { createHash } from "node:crypto";
import { z } from "zod";

const version = "synthetic-text-v1";
const maxLength = 65_536;
const revisionId = z
  .string()
  .min(1)
  .max(256)
  .refine(
    (id) => id === id.trim() && !/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(id),
  );
const revision = z.strictObject({
  kind: z.literal("synthetic"),
  revisionId,
  format: z.enum(["plain", "markup"]),
  text: z
    .string()
    .min(1)
    .max(maxLength)
    .refine((s) => !/\p{Cs}/u.test(s)),
  withdrawn: z.boolean(),
});
const reference = z.strictObject({
  revisionId,
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  start: z.int().nonnegative(),
  end: z.int().positive(),
  quote: z
    .string()
    .max(maxLength)
    .refine((s) => s.trim().length > 0),
});

const entities = new Map([
  ["amp", "&"],
  ["apos", "'"],
  ["quot", '"'],
  ["lt", "<"],
  ["gt", ">"],
  ["nbsp", "\u00a0"],
]);

function decodeEntity(name: string) {
  const named = entities.get(name);
  if (named) return named;
  if (name.startsWith("#")) {
    const value = name.startsWith("#x")
      ? parseInt(name.slice(2), 16)
      : Number(name.slice(1));
    if (value <= 0x10ffff && (value < 0xd800 || value > 0xdfff))
      return String.fromCodePoint(value);
  }
  throw Error("invalid_markup");
}

// This is a small fixture grammar. Treat the result as untrusted text, even
// when entities decode to angle brackets. Never render it as HTML.
function readMarkup(source: string) {
  const token =
    /<(\/?)(b|i|em|strong|code|p|div)>|<br\s*\/?>|&([a-z]+|#[0-9]{1,7}|#x[0-9a-fA-F]{1,6});|[^<&]+/gy;
  const stack: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  let text = "";
  while (token.lastIndex < source.length) {
    const match = token.exec(source);
    if (!match) throw Error("invalid_markup");
    const [raw, closing, tag, entity] = match;
    if (tag) {
      if (!closing) stack.push(tag);
      else if (stack.pop() !== tag) throw Error("invalid_markup");
      if (tag !== "p" && tag !== "div") continue;
    }
    const replacement = entity
      ? decodeEntity(entity)
      : raw.startsWith("<")
        ? " "
        : raw;
    for (let i = 0; i < replacement.length; i++) {
      starts.push(replacement === raw ? match.index + i : match.index);
      ends.push(replacement === raw ? match.index + i + 1 : token.lastIndex);
    }
    text += replacement;
  }
  if (stack.length) throw Error("invalid_markup");
  return { text, starts, ends };
}

const graphemes = new Intl.Segmenter("und", { granularity: "grapheme" });

// Offsets are half-open UTF-16 ranges, like String.slice. Start and end
// maps are separate because removed tags can lie between adjacent spans.
function mapText(source: string, format: "plain" | "markup") {
  const markup = format === "markup" ? readMarkup(source) : undefined;
  const visible = markup?.text ?? source;
  if (/\p{Bidi_Control}|(?![\t\r\n])\p{Cc}/u.test(visible))
    throw Error("invalid_revision");

  const starts = new Map<number, number>();
  const ends = new Map<number, number>();
  let text = "";
  let space = false;
  for (const { segment, index } of graphemes.segment(visible)) {
    const start = markup?.starts[index] ?? index;
    const after = index + segment.length;
    const end = markup?.ends[after - 1] ?? after;
    if (/^\s+$/u.test(segment)) {
      if (text.length && !space) {
        starts.set(text.length, start);
        text += " ";
        space = true;
      }
      if (space) ends.set(text.length, end);
      continue;
    }
    space = false;
    starts.set(text.length, start);
    text += segment.normalize("NFC");
    ends.set(text.length, end);
  }
  if (space) text = text.slice(0, -1);
  if (!text || text.length > maxLength) throw Error("invalid_revision");
  return { text, starts, ends };
}

/** Build a resolver for a single supplied snapshot. Rebuild on withdrawal or edit. */
export function normalizeEvidence(input: unknown) {
  const parsed = revision.safeParse(input);
  if (!parsed.success) throw Error("invalid_revision");
  const { kind, revisionId, format, text: source, withdrawn } = parsed.data;
  if (withdrawn) throw Error("withdrawn");
  const { text, starts, ends } = mapText(source, format);
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([version, revisionId, format, source]))
    .digest("hex");
  const identity = { kind, revisionId, version, fingerprint };

  function resolve(candidate: unknown) {
    const result = reference.safeParse(candidate);
    if (!result.success) throw Error("invalid_reference");
    const ref = result.data;
    if (ref.revisionId !== revisionId || ref.fingerprint !== fingerprint)
      throw Error("revision_mismatch");
    if (ref.start >= ref.end || ref.end > text.length)
      throw Error("invalid_reference");
    const start = starts.get(ref.start);
    const end = ends.get(ref.end);
    if (start === undefined || end === undefined)
      throw Error("invalid_boundary");
    if (text.slice(ref.start, ref.end) !== ref.quote)
      throw Error("quote_mismatch");
    return {
      ...identity,
      normalized: { start: ref.start, end: ref.end, quote: ref.quote },
      original: { start, end, quote: source.slice(start, end) },
    };
  }

  return Object.freeze({ ...identity, text, resolve });
}
