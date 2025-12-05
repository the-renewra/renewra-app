# Reference Always — Urgent Gap Tracker

## Workflow Algorithm (Landing → Onboarding → Clerk Auth → App)
1. **Landing (`/`)**: Always accessible; initializes Clerk and Supabase context, primes IndexedDB banner if needed.
2. **Onboarding (`/onboarding`)**: Gate until `onboardingComplete` Supabase + Clerk metadata flips true; triggers `/api/user/onboarding` upsert.
3. **Auth (`/auth`)**: Allowed only after onboarding; ensures `isLoaded && isSignedIn` before any API call; Clerk session established here.
4. **App Shell (`/home` et al.)**: `WorkflowGate` blocks entry until onboarding + auth + profile preferences exist; data fetching kicks off with AppContext hydration, toast-wrapped async operations, and Supabase persistence.

## Blockers Detected & Resolved (2025-12-02)
| Severity | Symptom | Root Cause | Resolution |
| --- | --- | --- | --- |
| ✅ Critical | `Identifier 'App' has already been declared` during `npm run dev:both` and blank screen | `src/App.tsx` accidentally defined two different `App` components + duplicate default exports | Merged backend health guard into primary App, removed duplicate export |
| ✅ High | Unable to locate `CLERK_TEST_SESSION_COOKIE` for Cypress auth spec | Cookie only set when using Clerk test session; run `node scripts/create-test-session.mjs <user_id> 60` then export `CLERK_TEST_SESSION_COOKIE="__session=..."` | Created helper script `scripts/create-test-session.mjs` |
| ✅ Medium | Dev workflow lacks real-time trace of urgent fixes | Added this tracker to document algorithm, blockers, and remediation steps | Gap tracker established in `docs/gaps/gaps.md` |

**All blockers resolved. Validation passing: `npm run validate:phase1` ✅**

## Testing Strategy (Blunt + Repeating Cycle)
1. **`npm run dev:both`** after each fix → ensures Vite + backend boot cleanly.
2. **`npm run validate:phase1`** → health check + Jest suite for backend sync.
3. **`CLERK_TEST_SESSION_COOKIE` Cypress run** → Mint via `node scripts/create-test-session.mjs <user_id>` then `npx cypress run --spec e2e/atomic-workflow.cy.ts`.
4. **Manual landing→onboarding smoke** in browser with dev servers.

Re-run this cycle whenever a new blocker surfaces. Document deltas here before touching code to keep Phase 1+2 within the 10 min readiness window.
