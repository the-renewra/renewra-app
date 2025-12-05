## Project Instructions (Authoritative)

- [x] Verify that `.github/copilot-instructions.md` exists
- [x] Clarify project requirements
- [x] Scaffold the project
- [x] Customize the project
- [x] Install required extensions
- [x] Compile the project
- [x] Create and run task
- [x] Launch the project
- [x] Ensure documentation is complete

Core workflow: `landing → onboarding → Clerk auth (sign-in/out) → app (Home)` with Supabase/Clerk persistence.

### Hardening Checklist (must stay true)
- [x] Global error boundary wraps app
- [x] Contextual toast notifications for async failures (Clerk, IndexedDB, navigation)
- [x] IndexedDB health check with graceful fallback banner on app load
- [x] Centralized route guards ensure no backend calls before `isLoaded && isSignedIn`
- [x] Bounded exponential backoff polling (≤15s total) for onboardingComplete after onboarding
- [x] `/api/user/onboarding` upserts Supabase `profiles` with `onboardingComplete=true` and mirrors Clerk metadata
- [x] `/api/user/profile` returns actionable 401/403/404 responses with guidance
- [x] Defensive SVG rendering (never throws when data missing)
- [x] Real-auth E2E test (`e2e/atomic-workflow.cy.ts`) validates landing → onboarding → Home (requires `CLERK_TEST_SESSION_COOKIE` env var)

### Acceptance Criteria & SLOs
- 0 premature API calls before Clerk readiness (verify via network logs)
- 99% onboarding transitions resolve within 15s or present actionable escape
- 100% new users receive Supabase profile row with `onboardingComplete=true`
- 0 infinite loading incidents; every failure exposes Retry/Re-onboard/Logout
- 0 SVG runtime errors across repeated navigations

### Operational Notes
- Never block on IndexedDB: log warning, show passive banner, continue in Supabase-first mode
- Keep changes minimal, reversible, and focused on the core workflow
- Use continuous validation (manual run + Cypress) whenever changes touch auth/onboarding
- Configure Cypress by defining `CLERK_TEST_SESSION_COOKIE` before running atomic workflow spec
