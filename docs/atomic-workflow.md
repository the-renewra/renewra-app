# Atomic User Workflow (MVP)

## Step-by-Step Algorithm

1. **Landing (`/`)**
   - No session required.
   - User can view landing page.
2. **Onboarding (`/onboarding`)**
   - Accessed after clicking "Get Started" or similar.
   - User completes onboarding steps.
   - On success, set `onboardingComplete` in user profile/session.
   - Redirect to `/auth`.
3. **Auth (`/auth`)**
   - User signs in/up via Clerk.
   - On success, check `onboardingComplete`:
     - If not complete, redirect to `/onboarding`.
     - If complete, redirect to `/home`.
4. **App (`/home`, `/progress`, `/rewards`, `/profile`)**
   - Require valid session and `onboardingComplete`.
   - If missing, redirect to `/auth` or `/onboarding` as appropriate.
5. **At all times:**
   - If backend health fails, block app and show actionable error.
   - If session expires, show escape UI (logout/retry).
   - No infinite loading or dead-ends.

## Acceptance Criteria
- No route is accessible out of order.
- All errors are actionable.
- No limbo or infinite loading.
- Backend health is a hard precondition.

---

## Validation Checklist
- [ ] Backend `/api/health` returns 200 OK and `{ status: "ok" }` when healthy.
- [ ] All frontend routes are guarded as above.
- [ ] All error/escape flows are actionable.
- [ ] End-to-end workflow matches this algorithm.
