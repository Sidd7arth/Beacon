# Beacon screenshots

Captured on 27 December 2026 IST in Chrome against a local production build. The app used an isolated PostgreSQL database, an ephemeral owner account and the real worker process. The screenshots contain no production data.

## Owner sign-in

![Desktop sign-in form with an empty password field](login-desktop.png)

| Mobile sign-in | Incorrect test password |
| --- | --- |
| ![Empty mobile password form](login.png) | ![Inline feedback after a rejected login](login-denied.png) |

## System health

The owner can inspect the database, migration state, queue and worker heartbeat before running a check.

![Healthy services with no previous worker checks](owner-empty.png)

Selecting **Run check** sent a job through the local queue. The same completed job appears in both layouts.

![Completed worker check on desktop](owner.png)

![Completed worker check on mobile](owner-mobile.png)

## Source diagnostics

[Open the authenticated JSON response](sources.png) from `GET /api/sources`. All seven platforms require permission. The worker recorded skipped runs and made zero upstream requests. The Source Center interface is planned for Roadmap 8.

## Reproduce

Follow the [local setup instructions](../../README.md#9-local-development-and-configuration), then run `npm run build` and `npm run test:e2e`. The [browser test](../../tests/browser/owner.spec.ts) writes fresh PNGs to the ignored `test-results/` folder. Run identifiers and timestamps will vary.
