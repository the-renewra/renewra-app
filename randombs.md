# Randombs — Atomized Prioritized TODOs

Purpose: granular, action-oriented TODOs derived from the remediation plan. Each item is minimal, testable, and reversible.

Priority ordering: 1 = highest impact for core workflow (landing → onboarding → auth → home)

---

1) Canonical AuthGuard wrapper (Priority 1)
- Task: Add a single `AuthGuard` component and wrap top-level mount so the app follows: landing → auth → onboarding → home.
- Atomized steps:
  - Create `src/components/AuthGuard.tsx` (idempotent, polls Clerk readiness, redirects to `/` if not signed-in).
  - Update `src/main.tsx` mount to: `createRoot(root).render(<ClerkProvider> <AuthGuard><App/></AuthGuard></ClerkProvider>)`.
  - Add visible banner when Clerk not ready (non-blocking, dev-only style).
- Owner: frontend
- ETA: 30–45m
- Rollback: revert `main.tsx` and delete `AuthGuard.tsx`
- PIE: P=9 I=8 E=8 → ICE ≈ 8.3

---

2) Stabilize dev start scripts (Priority 2)
- Task: Simplify `package.json` scripts to ensure only one backend starts and frontend waits on backend health.
- Atomized steps:
  - Set `backend:dev` = `npx kill-port 5000 && cd backend && npm install && npm run dev` (already present) but ensure `dev:both` does *not* call `dev` recursively.
  - Remove `dev:both` alias that double-invokes `dev` or point `dev:both` to `npm run dev` only.
  - Add `docs/DEVELOPER_RUNBOOK.md` short snippet for two-terminal recommended start.
- Owner: devops/frontend
- ETA: 15–30m
- Rollback: restore previous `package.json`
- PIE: P=8 I=7 E=9 → ICE ≈ 8.0

---

3) Minimal diagnostics + global ErrorBoundary (Priority 3)
- Task: Add a dev-only diagnostics module that logs `window.onerror`, `unhandledrejection`, DOM probe, and a global `ErrorBoundary` component.
- Atomized steps:
  - Add `src/setupDiagnostics.ts` (dev-only guard: `if (!import.meta.env.DEV) return;`) with event listeners & small probe.
  - Add `src/components/CentralErrorBoundary.tsx` (if not present) or verify existing version; ensure it's used in `main.tsx`.
  - Wire non-blocking `fetch('/api/logs-debug', ...)` (best-effort) and document privacy note in `docs/DEVELOPER_RUNBOOK.md`.
- Owner: frontend
- ETA: 30m
- Rollback: remove `setupDiagnostics` import and delete file
- PIE: P=7 I=6 E=7 → ICE ≈ 6.7

---

4) Harden onboarding/profile endpoints (Priority 4)
- Task: Ensure `/api/user/onboarding` atomically upserts `profiles`, mirrors Clerk public metadata, updates `last_synced_at`, and returns actionable 4xx errors.
- Atomized steps:
  - Review `backend/routes/user.js` onboarding handler for validation and upsert semantics.
  - Add structured error responses: `{ status, message, recovery }` for 401/403/404.
  - Add server logs and try-catch that returns client-friendly guidance.
- Owner: backend
- ETA: 45–60m
- Rollback: restore previous route file from git
- PIE: P=7 I=7 E=6 → ICE ≈ 6.7

---

5) Seed + Clerk test-session automation (Priority 5)
- Task: Make `scripts/seed-dev.sql` idempotent and add a small script to create Clerk test session or to show how to use `CLERK_TEST_SESSION_COOKIE`.
- Atomized steps:
  - Confirm `scripts/seed-dev.sql` uses `ON CONFLICT DO NOTHING` for idempotency.
  - Add `scripts/create-clerk-test-session.mjs` (optional) that returns cookie instructions for E2E.
  - Document in `docs/DEVELOPER_RUNBOOK.md` how to set `CLERK_TEST_SESSION_COOKIE` for Cypress/E2E.
- Owner: backend/qa
- ETA: 1–2h
- Rollback: run targeted `DELETE` statements by seeded IDs
- PIE: P=6 I=5 E=5 → ICE ≈ 5.3

---

6) Add atomic E2E spec for landing → onboarding → home (Priority 6)
- Task: Create one Cypress spec (`e2e/atomic-workflow.cy.ts`) that exercises the full path using `CLERK_TEST_SESSION_COOKIE`.
- Atomized steps:
  - Ensure `cypress.config.js` references `baseUrl` and `env.CLERK_TEST_SESSION_COOKIE`.
  - Implement the spec and mark it `skip` locally unless cookie is present.
  - Add a README entry for running the spec locally.
- Owner: QA / frontend
- ETA: 2–3h
- Rollback: remove spec or disable in CI
- PIE: P=6 I=6 E=4 → ICE ≈ 5.3

---

7) IndexedDB health & passive banner (Priority 7)
- Task: Confirm `checkIndexedDbHealth` usage and ensure that when IndexedDB is unavailable the app shows passive banner and continues in Supabase-first mode.
- Atomized steps:
  - Verify `src/App.tsx` calls `checkIndexedDbHealth` on mount and surfaces passive banner/toast.
  - Add unit test for `checkIndexedDbHealth` behaviour if possible.
- Owner: frontend
- ETA: 30–45m
- Rollback: revert test/changes
- PIE: P=6 I=5 E=6 → ICE ≈ 5.6

---

8) Secrets & .gitignore / pre-commit hooks (Priority 8)
- Task: Run a manual repo check and add git hooks that prevent accidental pushes of `.env` or service-account keys.
- Atomized steps:
  - Add `.gitattributes` and `.gitignore` entries for `.env`, `*.key`, `*.pem`.
  - Provide `hooks/pre-commit` sample using `detect-secrets` / `git-secrets` (document in `docs/SECURITY.md`).
- Owner: devops
- ETA: 30–45m
- Rollback: remove hooks
- PIE: P=6 I=5 E=5 → ICE ≈ 5.3

---

9) Environment variable validation script (Priority 9)
- Task: Add `scripts/check-env.mjs` to validate presence of required `VITE_` vars locally before starting frontend.
- Atomized steps:
  - Define required list in `package.json` or `docs/ENV.md`.
  - Add script that exits non-zero if missing.
- Owner: devops
- ETA: 20–30m
- Rollback: remove script
- PIE: P=5 I=4 E=6 → ICE ≈ 5.0

---

10) Minimal README updates & runbook (Priority 10)
- Task: Add short `docs/DEVELOPER_RUNBOOK.md` with two‑terminal dev start steps and known troubleshooting (kill-port, health endpoints, Clerk cookie usage).
- Atomized steps:
  - Create `docs/DEVELOPER_RUNBOOK.md` with ordered commands and quick fixes.
  - Add a checklist for running the atomic E2E.
- Owner: engineering
- ETA: 30m
- Rollback: edit file
- PIE: P=5 I=4 E=6 → ICE ≈ 5.0

---

Notes & constraints
- Keep all changes minimal and reversible; commit small atomic PRs.
- Run browser diagnostics (console + network) when testing the AuthGuard change.
- Do not modify production environment variables or Supabase seeds without service-role credentials and a backup plan.

---

Next actions I can take for you now:
- Generate the exact `AuthGuard.tsx` + patch for `src/main.tsx` and `src/setupDiagnostics.ts` for you to apply.
- Or, generate `docs/DEVELOPER_RUNBOOK.md` and `scripts/check-env.mjs` first.

Reply with which file(s) you want me to produce now and I will create the patch files precisely and in the repo style.
