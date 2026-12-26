export type Provider = { invoke(): Promise<unknown> };
export async function runProvider(request: {
  approved: boolean;
  maximumMinor: number;
  provider?: Provider;
}) {
  if (!request.approved) return { state: "permission_required" } as const;
  // R1 has no billing authority. Reject unknown costs and all nonzero reservations.
  if (request.maximumMinor !== 0) return { state: "budget_blocked" } as const;
  if (!request.provider) return { state: "not_configured" } as const;
  return { state: "ok", result: await request.provider.invoke() } as const;
}
export const retryLimit = 2;
export const maxAttempts = 1 + retryLimit;
