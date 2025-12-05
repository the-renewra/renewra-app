# Reference Always — Dev Standards

## Continuous Validation Loop
1. **Prep**: Load `.env` (Clerk + Supabase secrets) and start from repo root.
2. **Run `npm run dev:both`**: Verify Vite + backend boot, fix compile/runtime errors immediately.
3. **Execute `npm run validate:phase1`**: Confirms backend health endpoint and Jest guard suites.
4. **Smoke realistic workflow**: Landing → onboarding → Clerk auth → `/home` while logging console/network for unauthorized calls.
5. **Record**: Append outcomes + blockers to `docs/gaps/gaps.md` before moving on.

## Parallel Phase Delivery
- **Phase 1 (Auth + Persistence)**
  - Keep Clerk + Supabase calls behind `isLoaded && isSignedIn` guards.
  - Ensure `/api/user/onboarding`, `/api/user/profile`, `/api/user/stats` respond with actionable statuses (401/403/404) and log toast guidance.
  - Validate via `npm run validate:phase1` and manual smoke.
- **Phase 2 (UX polish + Stability)**
  - Ship non-blocking enhancements in parallel pods (skeletons, optimistic state, toast coverage, streak calc).
  - Each pod: design doc note → implementation → targeted test (unit/e2e) → docs update.
  - Never regress Phase 1 readiness; reuse same validation loop augmented with Cypress auth workflow.

## Session Token Generation (Clerk E2E)
1. Ensure `CLERK_SECRET_KEY` is defined in `.env`.
2. Run `node scripts/create-test-session.mjs <user_id> [minutes]` to mint a test cookie.
3. Export value before Cypress runs: `set CLERK_TEST_SESSION_COOKIE="__session=..."` (PowerShell `setx` or env var).
4. Keep tokens short-lived (≤60 min) and delete stale sessions in Clerk dashboard.

## Manual Task Delegation Template
- **Immediate** (before coding): secrets rotation, Supabase SQL migrations, Clerk dashboard changes.
- **Post-Fix**: production deploy, end-to-end user acceptance, analytics verification.
- Track both lists inside `docs/gaps/phase2.md` with owners + timestamps.

## No-Limbo Rule
- Any async failure must emit toast + escape action (Retry/Re-onboard/Logout).
- IndexedDB issues: log warning, surface passive banner, never block Supabase calls.
- If a blocker arises, halt coding, document in `docs/gaps/gaps.md`, outline fallback path, then continue.
