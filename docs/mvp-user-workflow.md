# Renewra MVP User Workflow (Algorithmic Sketch)

## 1. Landing Page
- User visits `/`.
- Sees seasonal background, hero, CTA, testimonials, preview, footer.
- Clicks "Start Your Renewra" → navigates to onboarding.

## 2. Onboarding Quiz (5 Steps)
- User answers 5 questions (cycle, focus, intensity, time, name).
- Each answer updates local state.
- Navigation: Next/Back, cannot skip, keyboard accessible.
- On finish:
  - POST to `/api/user/onboarding` (Supabase upsert + Clerk metadata update).
  - Show blocking spinner and contextual error state during submission.
  - Trigger exponential backoff polling (≤15s total) against `/api/user/profile` until `onboardingComplete === true`.
  - On success, run `window.__APP_CONTEXT__.refreshData()` and SPA-navigate to `/home`.
  - On timeout or failure, surface Retry, Re-onboard, and Logout escape actions.
  - All async failures surface contextual toast notifications.
  - Global error boundary remains the final safety net for uncaught issues.

## 3. Dashboard & Protected Routes (Home, Profile, Rewards, Progress)

- On load failure (API, session, or data error):
  - Show fallback UI with error message, Retry, and Logout buttons.
  - Retry attempts to reload data; Logout signs out and redirects to /auth.
  - All async failures show contextual toast notifications.
  - Session expiry is detected and surfaced to the user with actionable feedback.
  - No limbo loops: user always has an escape route.
  - Error handling is consistent and seamless across all protected routes.

## 3. Dashboard `/home`
- Loads user data from Supabase via backend, gated by Clerk session.
- Surfaces 3-5 micro-routine cards (10-min routines, seasonal, personalized).
- User can swipe/keyboard through routines.
- Completes a routine:
  - XP, Sparks, streaks update locally and sync through backend (Supabase/Clerk).
  - Haptic feedback, animation, progress bar.

## 4. Rewards `/rewards`
- User redeems Sparks for rewards (themes, packs, avatars).
- Reward unlocks persist through backend APIs; IndexedDB is optional cache.

## 5. Progress `/progress`
- Shows level, streak, mascot, seasonal stats.
- Data hydrates from backend; IndexedDB is a best-effort cache.

## 6. Social/Share
- User can share badges, stats via Web Share API.

---

# Gaps & Prioritization Table (Post-Fix)
| Gap/Issue                        | Status    | Immediate Action |
|----------------------------------|-----------|------------------|
| Onboarding quiz broken/1 Q only  | Fixed     | Restored 5 Q, fixed nav |
| State not syncing after onboard  | Fixed     | Centralized Clerk gating + Supabase upsert |
| SPA navigation not used          | Fixed     | Used React Router nav |
| Offline onboarding not robust    | Fixed     | IndexedDB health banner + Supabase-first flow |
| Routine completion not syncing   | Pending   | Ensure local+backend sync |
| Rewards not redeeming locally    | Pending   | Fix IndexedDB logic |
| Docs not up to date              | Fixed     | Updated instructions |

---

# Immediate Algorithm for Onboarding (Post-Fix)
1. Render 5-question quiz.
2. On each answer, update local state.
3. On finish:
  a. POST preferences to `/api/user/onboarding` (Supabase upsert + Clerk metadata).
  b. Show blocking spinner until response resolves.
  c. Start exponential backoff polling (≤15s total) against `/api/user/profile`.
  d. On success, invoke `window.__APP_CONTEXT__.refreshData()` and navigate to `/home`.
  e. On timeout or hard failure, surface Retry, Re-onboard, and Logout actions.
4. On `/home`, hydrate from backend via AppContext.
5. If IndexedDB unavailable, continue without offline caching (banner already shown on app load).

---

# MVP User Workflow Algorithm

## Intended User Flow

1. **Landing Page (`/`)**
   - Always visible to unauthenticated users.
   - Only path for unauthenticated users.
2. **Clerk Auth (`/auth`)**
   - User signs in/up.
   - Only accessible after clicking "Sign in" or similar from landing.
3. **Onboarding (`/onboarding`)**
   - Only accessible to authenticated users who have not completed onboarding.
   - Never shown to unauthenticated users.
4. **Main App (`/home`, `/profile`, etc.)**
   - Only accessible to authenticated, onboarded users.

## Route Guard Logic (WorkflowGate)
- Only allow `/onboarding` for authenticated, not-yet-onboarded users.
- Unauthenticated users can only access `/` and `/auth`.
- All other routes strictly enforced.

## Index Page
- If not signed in, show landing.
- If signed in and not onboarded, redirect to `/onboarding`.
- If signed in and onboarded, redirect to `/home`.

## Onboarding Page
- Remove all logic/UI for unauthenticated users.
- Only show onboarding for authenticated users (enforced by WorkflowGate).

## E2E Test Coverage
- Cypress `e2e/atomic-workflow.cy.ts` covers landing → auth → onboarding → home using a real Clerk session cookie (`CLERK_TEST_SESSION_COOKIE`).

---

**This document is the single source of truth for the MVP user workflow. All code and tests must strictly follow this algorithm.**
