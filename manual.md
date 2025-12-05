# Manual Inputs & Ops Guide

This note documents every value that must be supplied manually when bootstrapping the Renewra reset stack. Treat it as the single source of truth for secrets, seeded data, and validation steps that cannot be automated yet.

## 1. Environment Secrets
Populate `.env` **and** `.env.local` with the following keys before running any scripts:

| Key | Purpose | Notes |
| --- | --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk frontend SDK | Lives in Clerk dashboard → Applications. Required for Vite dev server and Cypress.
| `CLERK_SECRET_KEY` | Clerk backend auth | Needed by Express backend (`server.js`) and Phase validations.
| `CLERK_TEST_SESSION_COOKIE` | Cypress auth session | Exported in shell before running `npx cypress run --config-file e2e/cypress.config.ts`. Capture from Clerk dashboard → Users → Create test user → Inspect browser cookie `__session`.
| `SUPABASE_URL` | Supabase REST endpoint | Project settings → API. Shared between frontend and backend.
| `SUPABASE_ANON_KEY` | Client-side key | Needed in `src/lib/db.ts` + Vite.
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side key | Used by Express backend + validation script for writes.
| `REDIS_URL` *(optional)* | Session cache | Only if running multi-instance server.js with Redis adapter.

> Tip: run `npm config set script-shell "C:\\Windows\\System32\\cmd.exe"` if Windows defaults to PowerShell and `.env` expansion fails.

## 2. Supabase Manual Inputs
1. Run `scripts/seed-dev.sql` against your Supabase project once per environment. It creates `profiles`, `routine_completions`, `reward_redemptions`, `rewards`, and `routines` with the columns expected by the new stats pipeline.
2. Manually verify Row Level Security policies allow the service role to `select/insert/update` on the three tables above. Until automation lands, use the Supabase SQL editor → `Auth` tab to toggle policies.
3. Backfill any legacy `profiles.preferences` objects with the numeric fields the API now enforces:
   ```json
   {
     "xp": 0,
     "sparks": 0,
     "level": 1,
     "currentStreak": 0,
     "longestStreak": 0,
     "totalCompletions": 0
   }
   ```
   Profiles missing these numbers will be normalized at runtime, but the initial manual pass prevents misleading stats in analytics.

## 3. Clerk Inputs
1. Create a "Recovery Harness" user in Clerk with email + password.
2. Generate a long-lived session cookie:
   - Sign into your frontend locally (`npm run dev`).
   - Open DevTools → Application → Cookies → `http://localhost:5173` → `__session`.
   - Copy the value into your terminal session before running Cypress: `set CLERK_TEST_SESSION_COOKIE=...` (Windows `cmd`).
3. Mirror onboarding metadata inside Clerk by running the onboarding flow once per environment. The `/api/user/onboarding` endpoint now writes `publicMetadata.onboardingComplete=true`, but Clerk still requires a human to verify the flag the first time.

## 4. Validation & Smoke Testing
| Step | Manual Action |
| --- | --- |
| Phase 1 validation | `npm run validate:phase1` (spawns its own backend). Ensure Supabase + Clerk secrets exist or script aborts.
| Manual smoke | `npm run dev` (frontend) + `npm run backend:dev` (backend) in two terminals if you need live logs outside the validation harness.
| Cypress auth workflow | `set CLERK_TEST_SESSION_COOKIE=...` then `npx cypress run --spec e2e/atomic-workflow.cy.ts`. Requires Clerk cookie above.

During each manual run, capture the timestamp + SHA in `docs/tests-tracking.md`.

## 5. Operational Runbook
1. **Cache reset:** `npm run clear:cache` (via `AppContext.clearCacheAndRefresh()`) still needs a manual confirmation in UI. Use when IndexedDB corruption banner appears.
2. **Supabase fallback:** If IndexedDB fails its health check, acknowledge the passive banner and continue—the app already switches to Supabase-first mode.
3. **Profile recovery:** If `/api/user/profile` returns `403/404`, trigger "Re-Onboard" from the in-app error boundary. That flow runs `/api/user/onboarding` + Clerk metadata sync automatically after you confirm the modal.

Keeping these manual actions in sync ensures onboarding → Clerk auth → Supabase persistence continues to satisfy the hardening SLOs.
