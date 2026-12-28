export const signals = [
  "pain",
  "request",
  "workaround",
  "comparison",
  "neutral",
  "unknown",
] as const;
export const perspectives = [
  "firsthand",
  "hearsay",
  "speculation",
  "promotion",
  "unclear",
] as const;
export const fields = [
  "actor",
  "job",
  "context",
  "barrier",
  "consequence",
  "workaround",
  "buyingStatement",
] as const;
export type Field = (typeof fields)[number];
type Signal = (typeof signals)[number];
type Perspective = (typeof perspectives)[number];
type Ranges = Partial<Record<Field, [number, number]>>;
type Decision = {
  signal: Signal;
  perspective: Perspective;
  state: "extracted" | "review" | "excluded";
  reason:
    | "unrecognized"
    | "ambiguous_context"
    | "indirect"
    | "no_problem"
    | "missing_actor"
    | "time_only"
    | null;
  ranges: Ranges;
};

// A small, explicit English grammar for offline exercises. Each named capture
// is a source range, never a generated description of the speaker or problem.
const primary: [Signal, RegExp][] = [
  [
    "pain",
    // Only direct, internal actors with a stated cause. "Our customers"
    // and quoted or attributed reports cannot establish firsthand pain.
    /^(?<actor>I|we|our (?:(?:(?:support|maintenance|operations|sales|warehouse) )?team|crew|staff|dispatchers|drivers|operators|technicians)) (?:cannot|can['’]t|struggle to|(?:am|is|are) unable to) (?<job>.+?) because (?<barrier>.+)$/di,
  ],
  [
    "pain",
    /^(?<actor>I|we) (?<barrier>(?:cannot|can['’]t|struggle to|have no way to|(?:do not|don['’]t) know how to) (?<job>.+))$/di,
  ],
  [
    "pain",
    /^(?<job>\p{L}+ing .+?) (?<barrier>keeps failing|fails|times out)$/diu,
  ],
  [
    "pain",
    /^(?<actor>I|we) (?<consequence>(?:spend|waste) \d+(?:\.\d+)? (?:minutes?|hours?|days?)) (?:(?<context>every (?:day|week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)) )?(?<job>(?:manually )?\p{L}+ing .+)$/diu,
  ],
  [
    "pain",
    /^(?<job>\p{L}+ing .+?) (?<consequence>takes \d+(?:\.\d+)? (?:minutes?|hours?|days?))$/diu,
  ],
  [
    "request",
    /^(?<actor>I|we) (?:need to|want to|would like to) (?<job>.+)$/di,
  ],
  ["request", /^please (?:add|support) (?<job>.+)$/di],
  [
    "workaround",
    /^(?<workaround>(?<actor>I|we) use .+? to (?<job>.+) as a workaround)$/di,
  ],
  ["comparison", /^(?<actor>I|we) compared .+? (?:with|to) .+$/di],
];

const consequencePattern =
  /^(?<consequence>(?:this|it|that) (?:costs|delays|blocks|takes|prevents) .+)$/di;
const followups = [
  consequencePattern,
  /^(?<workaround>(?<speaker>I|we) (?:use|run|maintain) .+ instead)$/di,
  // Require an explicit link to the current problem. Preserve "would pay".
  /^(?<buyingStatement>(?<speaker>I|we)(?: pay| would pay|['’](?:m|re) (?:already )?paying) [£€$₹]\d+(?:\.\d{1,2})?(?:\/(?:month|year|week))? for (?:this|a workaround for this|(?:software|a tool) that (?<barrier>doesn['’]t solve this|does not solve this)))$/di,
];

function capture(ranges: Ranges, match: RegExpExecArray, offset: number) {
  for (const field of fields) {
    const bounds = match.indices?.groups?.[field];
    if (!bounds) continue;
    if (ranges[field]) return false;
    ranges[field] = [offset + bounds[0], offset + bounds[1]];
  }
  return true;
}

function indirectSignal(text: string): Signal {
  if (/\b(?:not|never|no longer|no trouble)\b/i.test(text)) return "unknown";
  if (/\b(?:cannot|can['’]t|struggle to)\b/i.test(text)) return "pain";
  if (/\b(?:need to|want to)\b/i.test(text)) return "request";
  return "unknown";
}

// Never concatenate fields from separate speakers or ignore an unexplained
// sentence. A later correction can invalidate an otherwise literal quote.
export function classify(text: string): Decision {
  const uncertain: Decision = {
    signal: "unknown",
    perspective: "unclear",
    state: "review",
    reason: "ambiguous_context",
    ranges: {},
  };
  if (
    text.length > 2048 ||
    /[?;"“”<>]|\b(?:ignore previous|ignore all|call a tool|invoke|send_email)\b/i.test(
      text,
    )
  )
    return uncertain;
  if (/^(?:try our|buy our|sign up|introducing|check out our)\b/i.test(text))
    return {
      signal: "neutral",
      perspective: "promotion",
      state: "excluded",
      reason: "no_problem",
      ranges: {},
    };
  if (
    /^(?:I heard|we heard|people say|a colleague says|a customer said|they say)\b/i.test(
      text,
    )
  )
    return {
      ...uncertain,
      signal: indirectSignal(text),
      perspective: "hearsay",
      reason: "indirect",
    };
  if (/^(?:maybe|perhaps|if)\b|\b(?:might|could|probably)\b/i.test(text))
    return {
      ...uncertain,
      signal: indirectSignal(text),
      perspective: "speculation",
      reason: "indirect",
    };

  const [first, ...rest] = text.replace(/[.!]$/, "").split(/[.!] /);
  if (
    rest.length > 3 ||
    /,|\b(?:but|however|unless|except|if|actually|correction|instead of|whether|and (?:they|he|she|we|I|our))\b/i.test(
      text,
    )
  )
    return uncertain;
  const negated =
    /^(?:I|we) (?:(?:no longer|never|don['’]t|do not) (?:need|want|struggle|have trouble)|have no (?:trouble|problem))\b/i.test(
      first,
    );
  if (
    !rest.length &&
    (negated ||
      /^(?!I |we )[\p{L} ]+ (?:are|is) (?:listed|available|included)\b/iu.test(
        first,
      ))
  )
    return {
      signal: "neutral",
      perspective: negated ? "firsthand" : "unclear",
      state: "excluded",
      reason: "no_problem",
      ranges: {},
    };
  if (
    /\b(?:not|never|no|without|false|fixed|resolved|denied)\b|n['’]t\b/i.test(
      text
        .replace(
          /^(?:I|we|our (?:\p{L}+ )?\p{L}+) (?:can['’]t|have no way to|(?:do not|don['’]t) know how to) /iu,
          "",
        )
        .replace(/ that (?:doesn['’]t|does not) solve this[.!]?$/i, ""),
    )
  )
    return uncertain;

  const ranges: Ranges = {};
  let signal: Signal = "unknown";
  for (const [label, pattern] of primary) {
    const match = pattern.exec(first);
    if (!match) continue;
    capture(ranges, match, 0);
    signal = label;
    break;
  }
  if (signal === "unknown") return { ...uncertain, reason: "unrecognized" };
  const actor = ranges.actor && text.slice(...ranges.actor).toLowerCase();
  // Split an explicitly linked consequence only inside a distinct cause.
  // The spans still refer to the normalized source, including any markup map.
  if (ranges.barrier && ranges.job && ranges.barrier[0] >= ranges.job[1]) {
    const [start, end] = ranges.barrier;
    const cause = text.slice(start, end);
    const parts = cause.split(/ and (?=(?:this|that|it) )/i);
    if (parts.length > 1) {
      const consequence = consequencePattern.exec(parts[1]);
      const stop = start + parts[0].length;
      if (
        parts.length !== 2 ||
        !consequence ||
        !capture(ranges, consequence, stop + " and ".length)
      )
        return uncertain;
      ranges.barrier = [start, stop];
    }
  }
  let offset = first.length + 2;
  for (const sentence of rest) {
    const match = followups
      .map((pattern) => pattern.exec(sentence))
      .find(Boolean);
    const speaker = match?.groups?.speaker;
    if (
      !match ||
      !actor ||
      (speaker && speaker.toLowerCase() !== actor) ||
      !capture(ranges, match, offset)
    )
      return uncertain;
    offset += sentence.length + 2;
  }
  // A measured duration alone says nothing about frustration.
  if (
    ranges.consequence &&
    !ranges.barrier &&
    /^(?:spend|takes) /i.test(text.slice(...ranges.consequence))
  )
    return {
      ...uncertain,
      perspective: actor ? "firsthand" : "unclear",
      reason: "time_only",
      ranges,
    };
  if (!actor) return { ...uncertain, signal, reason: "missing_actor", ranges };
  return {
    signal,
    perspective: "firsthand",
    state: "extracted",
    reason: null,
    ranges,
  };
}
