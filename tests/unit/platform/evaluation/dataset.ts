import { createHash } from "node:crypto";
import { inputs } from "./inputs.ts";
import { labels } from "./labels.ts";

const pinned =
  "eb7a6ff0928f048a6b60ba92c762a23be99f974432dfaf984123b8af80b3186e";

export function verifyDataset() {
  const digest = createHash("sha256")
    .update(JSON.stringify({ inputs, labels }))
    .digest("hex");
  if (digest !== pinned)
    throw new Error("Unexpected kiln-v1 dataset or label drift");
  return digest;
}
