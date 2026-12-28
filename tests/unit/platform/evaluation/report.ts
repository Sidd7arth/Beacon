import { isDeepStrictEqual } from "node:util";
import { inputs, metadata } from "./inputs.ts";
import { labels } from "./labels.ts";
import { verifyDataset } from "./dataset.ts";
import { dispatch, removal, search } from "./exercise.ts";

function ratio(n: number, d: number) {
  return d ? n / d : null;
}
type Decision = { id: string; expected: boolean; accepted: boolean };
export function confusion(rows: Decision[]) {
  const falseAccepts = rows
    .filter((r) => !r.expected && r.accepted)
    .map((r) => r.id);
  const falseRejects = rows
    .filter((r) => r.expected && !r.accepted)
    .map((r) => r.id);
  const tp = rows.filter((r) => r.expected && r.accepted).length;
  const tn = rows.filter((r) => !r.expected && !r.accepted).length;
  return {
    samples: rows.length,
    tp,
    tn,
    fp: falseAccepts.length,
    fn: falseRejects.length,
    falseAccepts,
    falseRejects,
    precision: ratio(tp, tp + falseAccepts.length),
    recall: ratio(tp, tp + falseRejects.length),
  };
}

type Ranking = {
  id: string;
  expected: readonly string[] | string;
  actual: string[] | string;
};
export function ranking(rows: Ranking[]) {
  let hits = 0,
    returned = 0,
    relevant = 0,
    exactOrdered = 0;
  const emptyTruth: string[] = [],
    blocked: string[] = [],
    missed: string[] = [],
    extra: string[] = [],
    mismatches: string[] = [];
  const cases = rows.map(({ id, expected, actual }) => {
    const exact = isDeepStrictEqual(expected, actual);
    if (!exact) mismatches.push(id);
    if (typeof expected === "string") blocked.push(id);
    else {
      if (exact) exactOrdered++;
      if (!expected.length) emptyTruth.push(id);
      const predicted = typeof actual === "string" ? [] : actual;
      const found = expected.filter((item) => predicted.includes(item)).length;
      missed.push(...expected.filter((item) => !predicted.includes(item)));
      extra.push(...predicted.filter((item) => !expected.includes(item)));
      hits += found;
      returned += predicted.length;
      relevant += expected.length;
      return {
        id,
        expected,
        actual,
        precision: ratio(found, predicted.length),
        recall: ratio(found, expected.length),
      };
    }
    return { id, expected, actual, precision: null, recall: null };
  });
  return {
    limit: metadata.limit,
    samples: rows.length,
    eligible: rows.length - blocked.length,
    blocked,
    emptyTruth,
    exactOrdered,
    hits,
    returned,
    relevant,
    precision: ratio(hits, returned),
    recall: ratio(hits, relevant),
    missed,
    extra,
    mismatches,
    cases,
  };
}
function compare(a: { id: string }, b: { id: string }) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
export async function report(reverse = false) {
  const digest = verifyDataset();
  const order = <T>(values: readonly T[]) =>
    reverse ? [...values].reverse() : [...values];
  const routes = await Promise.all(
    order(inputs.routes).map(async (row) => {
      const [expectedCalls, expected] = labels.routes[row.id];
      return {
        ...(await dispatch(row)),
        mode: row.mode,
        expectedCalls,
        expected,
      };
    }),
  );
  routes.sort(compare);
  const modes = (["local_only", "hosted_only", "hybrid"] as const).map(
    (mode) => ({
      mode,
      ...confusion(
        routes
          .filter((r) => r.mode === mode)
          .map((r) => ({
            id: r.id,
            expected: r.expectedCalls === 1,
            accepted: r.calls > 0,
          })),
      ),
    }),
  );
  const inference = await Promise.all(
    order(inputs.inference).map(async (row) => ({
      ...(await dispatch(row)),
      expected: labels.inference[row.id],
    })),
  );
  inference.sort(compare);
  const attempts = [];
  for (const row of order(inputs.attempts)) {
    const [expected, calls, ms, cached] = labels.attempts[row.id];
    attempts.push({
      ...(await dispatch(row)),
      expected,
      expectedCalls: calls,
      expectedMs: ms,
      expectedReplay: cached,
    });
  }
  attempts.sort(compare);
  const predictions = order(inputs.retrieval)
    .map((row) => ({
      id: row.id,
      expected: labels.retrieval[row.id as keyof typeof labels.retrieval],
      actual: search(order(row.points)),
    }))
    .sort(compare);
  const jobs = predictions
    .filter((p) => p.id === "n3")
    .map((p) => ({ ...p, expected: labels.job.n3 }));
  const lifecycle = removal(reverse);
  const differences = Object.entries(labels.lifecycle).map(
    ([field, expected]) => {
      const actual = lifecycle.ids[field as keyof typeof lifecycle.ids];
      return {
        field,
        expected,
        actual,
        missed: expected.filter((id) => !actual.includes(id)),
        extra: actual.filter(
          (id) => !(expected as readonly string[]).includes(id),
        ),
      };
    },
  );
  const count = (decision: string) =>
    inference.filter((r) => r.decision === decision).length;
  return {
    ...metadata,
    digest,
    routing: { samples: routes.length, modes, cases: routes },
    inference: {
      ...confusion(
        inference.map((r) => ({
          id: r.id,
          expected: r.expected === "synthetic",
          accepted: r.state === "synthetic",
        })),
      ),
      supported: count("synthetic"),
      abstentions: count("abstained"),
      fabricationsRejected: count("quote_mismatch"),
      wrongIdentity: count("request_mismatch"),
      truncations: count("truncated"),
      withdrawals: count("withdrawn"),
      cases: inference,
    },
    retrieval: ranking(predictions),
    jobRelevance: ranking(jobs),
    execution: { samples: attempts.length, cases: attempts },
    lifecycle: { samples: 1, ...lifecycle, differences },
  };
}

if (import.meta.main) console.log(JSON.stringify(await report(), null, 2));
