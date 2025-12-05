# Test Run Log Template

Use this file to record every meaningful test execution (local or CI). Keep newest entries on top; archive anything older than 30 days into `docs/archive/tests-YYYYMM.md`.

## How to Log a Run
1. Complete a test run (unit, integration, E2E, or combined CI pipeline).
2. Capture coverage %, runtime, commit SHA, and any failures.
3. Append a row to the table below.
4. If failures occur, link to issue/PR and include brief mitigation.

## Table
| Timestamp (UTC) | Commit SHA | Type (Unit/Integration/E2E/CI) | Result (Pass/Fail) | Coverage % | Duration | Notes / Issues |
|-----------------|------------|--------------------------------|--------------------|-------------|----------|----------------|
| 2025-12-04 10:02 | `HEAD` | Unit (AppContext) | Pass | n/a | 00:21 | `npm test -- --runTestsByPath src/contexts/AppContext.test.tsx` validating useClerkReady gating. |
| 2025-12-02 14:17 | `HEAD` | Phase1 (schema+unit) | Pass | n/a | 00:40 | `npm run validate:phase1` auto-starts backend + svg/AppContext unit tests. |
| 2025-12-02 14:05 | `HEAD` | Unit (targeted) | Pass | n/a (targeted) | 00:05 | `npm test -- src/utils/svg.test.ts src/contexts/AppContext.test.tsx` validating tracking + Clerk hydration guards. |
| 2025-12-02 03:24 | `2383489` | Workflow (manual) | Fail | n/a | 00:02 | `npm run dev:both` blocked: Vite failed to resolve `@sentry/react`. Installed dependency + retry pending. |

## Maintenance
- After 30 days, move rows into monthly archive file (`docs/archive/tests-YYYYMM.md`).
- Keep at least one successful CI entry per week.
- Whenever SLOs change, update `docs/testing-strategy.md` and note the change here.
