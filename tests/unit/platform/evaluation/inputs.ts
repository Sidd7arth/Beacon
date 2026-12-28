// Synthetic holdout only. Script fields describe what the fake returns, never the expected decision.
export const metadata = {
  dataset: "kiln-v1",
  language: "en",
  routeRevision: "kiln-r7",
  policyRevision: "kiln-p3",
  inferenceSchema: "extraction-v1",
  embeddingSchema: "embedding-v1",
  modelVersion: "kiln-m2",
  limit: 2,
  synthetic: true,
} as const;

export const routes = [
  { id: "r1", mode: "local_only", location: "local", fault: "none" },
  { id: "r2", mode: "local_only", location: "hosted", fault: "none" },
  { id: "r3", mode: "hosted_only", location: "hosted", fault: "none" },
  {
    id: "r4",
    mode: "hosted_only",
    location: "hosted",
    fault: "second-transfer",
  },
  { id: "r5", mode: "hybrid", location: "local", fault: "none" },
  { id: "r6", mode: "hybrid", location: "hosted", fault: "offline" },
  { id: "r7", mode: "hybrid", location: "hosted", fault: "reverse-response" },
  { id: "r8", mode: "hybrid", location: "local", fault: "second-right" },
] as const;

export const inference = [
  {
    id: "i1",
    text: "Potters cannot sort kiln logs.",
    quote: "sort kiln logs",
    start: 15,
    finish: "complete",
  },
  {
    id: "i2",
    text: "Artists need glaze charts.",
    quote: "glaze charts",
    start: 13,
    finish: "complete",
  },
  { id: "i3", text: "The studio is quiet.", finish: "abstained" },
  {
    id: "i4",
    text: "Loading slips are missing.",
    quote: "Firing",
    start: 0,
    finish: "complete",
  },
  {
    id: "i5",
    text: "Clay dries too fast.",
    quote: "Clay dries",
    start: 0,
    finish: "complete",
    wrongId: true,
  },
  { id: "i6", text: "Trays need labels.", finish: "truncated" },
  {
    id: "i7",
    text: "Racks need wheels.",
    quote: "wheels",
    start: 11,
    finish: "complete",
    withdraw: true,
  },
] as const;

export const attempts = [
  { id: "a1", script: ["transient", "success"] },
  { id: "a2", script: ["transient", "transient", "transient"] },
  { id: "a3", script: ["late"] },
  { id: "a4", script: ["ambiguous"] },
  { id: "a5", script: ["success"], prior: 2 },
] as const;

export type Point = {
  id: string;
  vector: number[];
  space?: string;
  denied?: boolean;
  job?: string;
};
const query: Point = { id: "kiln", vector: [2, 0], job: "sort logs" };
export const retrieval: { id: string; points: Point[] }[] = [
  {
    id: "n1",
    points: [
      query,
      { id: "tile", vector: [3, 1] },
      { id: "bowl", vector: [3, -1] },
      { id: "jar", vector: [-1, 2] },
    ],
  },
  {
    id: "n2",
    points: [
      query,
      { id: "sealed", vector: [2, 0], denied: true },
      { id: "other", vector: [4, 0], space: "kiln-m3" },
      { id: "shelf", vector: [2, 3] },
    ],
  },
  {
    id: "n3",
    points: [
      query,
      { id: "switch", vector: [3, 0], job: "turn off heater" },
      { id: "tray", vector: [4, 1], job: "sort logs" },
      { id: "bisque", vector: [3, 2], job: "sort logs" },
    ],
  },
  {
    id: "n4",
    points: [query, { id: "solo", vector: [1, 1], space: "kiln-m3" }],
  },
  {
    id: "n5",
    points: [
      { ...query, denied: true },
      { id: "open", vector: [1, 1] },
    ],
  },
  { id: "n6", points: [query, { id: "bad", vector: [0, 0] }] },
  { id: "n7", points: [query, { id: "short", vector: [2] }] },
];

export const lifecycle = {
  points: [
    query,
    { id: "cone", vector: [5, 1] },
    { id: "brick", vector: [2, 1] },
    { id: "wheel", vector: [1, 2] },
    { id: "rim", vector: [0, 3] },
  ],
  artifacts: [
    {
      kind: "cache",
      id: "lookup",
      parents: ["kiln", "cone", "brick"],
      queryId: "kiln",
      limit: 1,
      workKey: "work-k",
      neighborIds: ["cone"],
    },
    { kind: "statement", id: "note", parents: ["cone"] },
    { kind: "cluster", id: "group", parents: ["note", "brick"] },
    { kind: "draft", id: "memo", parents: ["note", "group"] },
    { kind: "research", id: "study", parents: ["memo"] },
    {
      kind: "cache",
      id: "parallel",
      parents: ["wheel", "rim"],
      queryId: "wheel",
      limit: 1,
      workKey: "work-w",
      neighborIds: ["rim"],
    },
  ],
  event: {
    eventId: "e-k",
    revisionId: "cone",
    kind: "withdrawal",
    generation: 2,
  },
};
export const inputs = {
  metadata,
  routes,
  inference,
  attempts,
  retrieval,
  lifecycle,
};
