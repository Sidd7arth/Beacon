import { z } from "zod";

export const sourceIds = [
  "hacker_news",
  "github",
  "stack_exchange",
  "yc_rfs",
  "reddit",
  "x",
  "product_hunt",
] as const;
export type SourceId = (typeof sourceIds)[number];
const labels = [
  "Hacker News",
  "GitHub",
  "Stack Exchange",
  "YC Requests for Startups",
  "Reddit",
  "X",
  "Product Hunt",
];
export function describe(id: SourceId, access: Access, configured: boolean) {
  return {
    id,
    label: labels[sourceIds.indexOf(id)],
    strategic: id === "yc_rfs",
    scope:
      access.scope && scopePattern.test(access.scope) ? access.scope : null,
    policyRevision: access.revision,
    capabilities: {
      incremental: configured,
      removalChecks: configured,
    },
  };
}

export const scopePattern = /^[a-z0-9][a-z0-9.+#-]{0,34}$/;
export const githubScope = "microsoft/vscode";
export const nativeId = z.string().regex(/^[1-9]\d{0,15}$/);
export const reference = z
  .strictObject({
    id: nativeId,
    url: z.url().max(240),
    created: z.int().positive().max(4102444800),
    updated: z.int().positive().max(4102444800),
  })
  .refine((r) => r.updated >= r.created);
export const pageSchema = z.strictObject({
  items: z.array(reference).max(30),
  more: z.boolean(),
  remaining: z.int().nonnegative().optional(),
  resumeAt: z.int().positive().optional(),
});
export type Page = z.infer<typeof pageSchema>;
export interface Connector {
  kind: "fixture" | "live";
  namespace: string;
  initialWindowSeconds?: number;
  recheckLimit?: number;
  fetchPage(input: {
    scope: string;
    from: number;
    through: number;
    page: number;
    remainingRequests: number;
    signal: AbortSignal;
  }): Promise<Page>;
  recheck(
    ids: string[],
    signal: AbortSignal,
  ): Promise<{ present: string[]; remaining?: number; resumeAt?: number }>;
}
type SourceFailure =
  | "rate_limited"
  | "permission_required"
  | "cursor_expired"
  | "inaccessible"
  | "upstream_error"
  | "invalid_response";
export class SourceError extends Error {
  readonly reason: SourceFailure;
  readonly resumeAt?: number;
  constructor(reason: SourceFailure, resumeAt?: number) {
    super(reason);
    this.reason = reason;
    this.resumeAt = resumeAt;
  }
}
export type Access = {
  enabled: boolean;
  revision: number | null;
  scope: string | null;
  reviewed_at: Date | null;
  expires_at: Date | null;
  revoked_at: Date | null;
  collection: boolean | null;
  storage: boolean | null;
  zero_cost: boolean | null;
  hold_until: Date | null;
};
export function checkAccess(
  id: SourceId,
  s: Access,
  now: Date,
  configured: boolean,
) {
  const reasons = [];
  if (!s.enabled) reasons.push("disabled");
  if (
    !s.revision ||
    !s.collection ||
    !s.storage ||
    !s.zero_cost ||
    s.revoked_at ||
    !s.reviewed_at ||
    s.reviewed_at > now ||
    !s.expires_at ||
    s.expires_at <= now
  )
    reasons.push("permission_required");
  if (!configured || !s.scope || !scopePattern.test(s.scope))
    reasons.push("not_configured");
  if (s.hold_until && s.hold_until > now) reasons.push("rate_limited");
  return {
    ...describe(id, s, configured),
    reasons,
    state: reasons[0] ?? null,
  };
}
