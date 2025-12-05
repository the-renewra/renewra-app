 # Renewra Remediation Checklist (Dec 2025)

## Scorecard Snapshot
- **Current rating:** 7/10 — landing → onboarding is unlocked but backend onboarding upsert + defensive UX still gate a 9/10.
- **Workflow ceiling:** blocked until `/api/user/onboarding` upserts Supabase + Clerk metadata and IndexedDB/Toast hardening is live.
- **Guiding constraints:** honor the hardening checklist (global error boundary, route guards, bounded polling, Supabase/Clerk parity).

## Blocking Remediation Checklist (ordered)
1. [x] **Clerk dependency integrity + health-first entry**
   - Completed by adding overrides, reinstalling, and guarding render behind `waitForBackendHealth()`.
   - Validation: `npm ls @clerk/shared` → single 3.36.x tree, landing renders after `/api/health` passes.
   - Rollback: `git checkout package.json src/main.tsx src/App.tsx && npm install`.
2. [x] **Public landing/onboarding with persisted quiz answers**
   - Completed by caching answers in `sessionStorage`, delaying Clerk until quiz done, and POSTing `/api/user/onboarding`.
   - Rollback: `git checkout src/pages/Landing.tsx src/pages/Onboarding.tsx`.
3. [x] **WorkflowGate + useTokenReadiness**
   - Completed by blocking protected routes until backend handshake succeeds; UI now shows “Finalizing backend readiness…”.
   - Rollback: `git checkout src/hooks src/components`.
4. [ ] **Backend onboarding upsert + Supabase migration**
   - Add migration for `profiles` (`onboarding_complete`, `renewal_cycle`, `focus_intensity`) and upsert inside `/api/user/onboarding` while mirroring Clerk metadata.
   - Validation: POST onboarding payload → Supabase row reflects quiz answers and returns actionable guidance.
   - Rollback: revert migration SQL + `backend/routes/user.js`; apply `inverse-schema.sql` if needed.
5. [ ] **Defensive UX (ErrorBoundary, contextual toasts, IndexedDB banner)**
   - Wrap app in global error boundary, emit toasts for async failures, and surface the existing IndexedDB fallback banner by default.
   - Validation: break `/api/user/onboarding` → toast + retry path appear; clearing IndexedDB triggers passive banner only.
   - Rollback: `git checkout src/components src/hooks src/contexts`.
6. [ ] **Bounded health/backoff + Clerk timeout guard**
   - Limit onboarding completion polling to ≤15s and show a Clerk readiness timeout message with escape actions.
   - Validation: throttle Clerk → UI surfaces retry/logout options without infinite spinner.
   - Rollback: `git checkout src/utils/healthCheck.ts src/App.tsx`.
7. [ ] **CI/E2E enforcement**
   - Add `.env.test.local`, inject `CLERK_TEST_SESSION_COOKIE`, and wire `e2e/atomic-workflow.cy.ts` into CI blocking builds on regression.
   - Validation: CI run passes atomic workflow using the exported cookie.
   - Rollback: disable the CI job temporarily.

## Supporting Workstreams
- [ ] **API contract docs:** ensure `/api/user/profile` and `/api/user/onboarding` guidance fields stay in sync with `docs/manual/supabase.md`.
- [ ] **Supabase seed verification:** run `scripts/seed-dev.sql` after each migration and log timestamp/SHA in `docs/tests-tracking.md`.
- [ ] **IndexedDB telemetry:** capture console warnings when fallback triggers and attach to `logs/dev-error-log.md` for visibility.

## Validation Gates
- [ ] `npm run build` — no compile/lint errors.
- [ ] `npm run dev --workspace=backend` + `npm run dev` — manual smoke shows landing → onboarding → Home.
- [ ] Browser network tab — zero `/api/*` calls prior to Clerk readiness.
- [ ] `npx cypress run --spec e2e/atomic-workflow.cy.ts` (with `CLERK_TEST_SESSION_COOKIE`).
- [ ] Supabase table editor — every new user row shows `onboarding_complete=true`, quiz answers, and mirrored metadata.

## SLOs & Acceptance Criteria
| Metric | Target | Validation |
| --- | --- | --- |
| Cold render (Landing or fallback) | ≤3s, 100% | Performance panel |
| Premature `/api/*` calls | 0 before `isLoaded && isSignedIn` | DevTools network log |
| Onboarding completion time | ≤15s or actionable escape | Bounded polling log + UX observation |
| Supabase onboarding persistence | 100% of new users | Query `profiles` |
| API errors expose guidance | 100% | Manual + automated tests |
| IndexedDB fallback resiliency | 100% banner coverage, no fatal errors | Manual scenario in `docs/manual/indexeddb.md` |
| E2E atomic workflow | ≥95% pass rate | Cypress CI |

## Rollback Matrix
- Schema issues → run `inverse-schema.sql`, redeploy `schema.sql`, and rerun `scripts/seed-dev.sql`.
- Frontend regressions → `git checkout src/**/*` for the feature in question and rerun `npm run build`.
- Clerk dependency drift → remove `node_modules`, reinstall, re-run `npm ls @clerk/shared`.

## Operational Notes
- Keep edits reversible and scoped to the checklist items above; capture validations in commit messages.
- Log every manual Supabase or Clerk action in `docs/tests-tracking.md` with timestamp + git SHA.
- When in doubt, follow the runbooks in `docs/manual/` before attempting a code change.
