# Verification and developer command contract

The [foundation scripts](../../package.json) now exist. Use Node 24 and npm 11. [Roadmap 1 evidence](ROADMAP-01-EVIDENCE.md) records observed runs. Later-stage commands remain proposals.

## Common checks

R1 establishes clean setup, quality and build scripts. Run from the project root in a disposable environment with local test credentials. After the first lockfile exists use the following sequence.

```text
npm ci
docker pull postgres:17-alpine
npm run typecheck
npm run lint
npm run format:check
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
```

The integration and browser suites create independent disposable Docker databases, migrate each twice, restrict tests to 127.0.0.1 and the beacon_test database, and stop their own containers. Use a local default Docker context with a named pipe or Unix socket. Clear explicit DOCKER_CONTEXT overrides. The browser suite requires OpenSSL on PATH or Git for Windows, and installed Chrome on Windows or Playwright Chromium. Use `npx playwright install chromium` when needed. The suite runs the production build on loopback behind a temporary self-signed TLS proxy. Ignore certificate errors only inside the test browser. No real credentials or upstream APIs are used.

For manual startup run `npm run setup:local` once, then `npm run db:migrate`. Use npm run dev and npm run worker separately for manual verification. The build must compile both web and worker targets. Test their production entry points with isolated configuration. Check migration replay and a previous-schema upgrade. R1 supplies an environment example with required status, descriptions and harmless placeholders. No secret value should be a developer default.

| First owner | Additional proposed command | Required conditions |
| --- | --- | --- |
| R2 | `npm run test:live -- --source stack_exchange` | Read-only local check after the approved worker has collected real records. Run only with the corresponding worker configuration. See [live procedure](ROADMAP-02-EVIDENCE.md) |
| R3 | `npm run test:evaluation` | Labeled held-out fixtures, versioned routes, disjoint calibration inputs and measured failures. Separate offline and real provider results |
| R5 | `npm run test:isolation` | Safe controlled sandbox tests, no external egress or credentials |
| R7 | `npm run test:recovery` | Fake clock, separate processes, duplicate jobs, lease expiry and outage checks. Extend to restore in R9 |
| R9 | `npm run test:security` | Configuration, access denial, retention, secret scanning and dependency review |
| R9 | `npm run test:load` | Private controlled workload, recorded hardware, collection limits and no upstream load |

## Test environments and evidence

- **Unit** uses pure functions, fixed times and deterministic fixtures. Include failure boundaries, schema rejection and the [scoring arithmetic example](OPPORTUNITY_EVALUATION.md).
- **Integration** uses real disposable PostgreSQL with the proposed extensions and queue. Apply migrations per suite. Refuse to reset any nonlocal database. Inject provider transports and clocks. Test concurrent attempts, idempotency and crash windows.
- **Browser** drives the real web application and backend using isolated test data, accessibility checks, seeded failure responses and a logged-out session. Test keyboard focus, accessible names, layout, reduced motion and contrast against [WCAG 2.2](https://www.w3.org/TR/WCAG22/). Keep test fixtures out of production.
- **Live** is separate from default CI. An unavailable scope is blocked. A successful metadata request never proves storage, AI processing or downstream publication. Observe real source and persistence boundaries separately.
- **Evidence** uses the [matrix](VALIDATION_MATRIX.md). Include environment, command, time, inputs, observed outcome, artifact, limitations, owner and next action. Review actual diffs, check whitespace with git diff --check in a worktree, inspect for secrets and compare to the stage gate before advancing.

## Documentation review

Read the saved Markdown files. Check all local targets including relative paths from roadmaps, numbering 01–09, dependency graph, all 15 sections and five work intervals in each, requirement IDs and validation rows in both directions, pack coverage 1–26 and totals for each weight table. Inspect publication boundary cases, permissions and all remaining approval gates manually. Without Git metadata use a file inventory and Git no-index whitespace checks, clearly distinguishing them from a working-tree diff.

Official references reviewed 2026-12-26 include [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/), [Vitest](https://vitest.dev/guide/), [Playwright](https://playwright.dev/docs/intro), [ESLint](https://eslint.org/docs/latest/use/getting-started) and [Prettier CLI](https://prettier.io/docs/cli). Verify exact compatible pins and browser binaries in R1.
