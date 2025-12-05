# Clerk Manual Runbook

Follow this guide whenever you need to provision credentials, capture a reusable auth session for Cypress, or verify that onboarding metadata flows from Renewra into Clerk.

## 1. Create the Recovery Harness User
1. Open https://dashboard.clerk.com/ and select the Renewra application.
2. Navigate to **Users → New user**.
3. Create a standard email/password account (e.g., `qa+reset@renewra.dev`).
4. Enable all required factors (email code + password) so you can log in through the landing → onboarding flow without additional setup.

## 2. Capture a Long-Lived Session Cookie
1. Start the local frontend: `npm run dev`.
2. In a separate terminal, start the backend: `npm run backend:dev`.
3. Sign into the app using the recovery harness user created above.
4. With the app still open, launch Chrome DevTools → **Application → Storage → Cookies → http://localhost:5173**.
5. Copy the value of the `__session` cookie.
6. Export it in your shell before running Cypress or any script that expects Clerk context:
   ```cmd
   set CLERK_TEST_SESSION_COOKIE=<paste-cookie-here>
   ```
7. Re-copy the cookie any time the session expires or you manually sign out.

## 3. Mirror Onboarding Metadata
1. From the local app, finish the onboarding quiz and let `/api/user/onboarding` complete.
2. In the Clerk dashboard, open **Users → <your harness user> → Metadata**.
3. Confirm `publicMetadata.onboardingComplete` is `true` and that `publicMetadata.profile` mirrors the quiz answers.
4. If the metadata is missing:
   - Re-run the onboarding API by clicking "Re-Onboard" from the in-app escape actions, or
   - Call `/api/user/onboarding` manually with a Clerk session token.
5. After manual adjustments, click **Save metadata** in the dashboard to persist changes.

## 4. Configure Environment Keys
1. Copy the following values from **Clerk Dashboard → Applications → API Keys**:
   - Publishable key → `VITE_CLERK_PUBLISHABLE_KEY`
   - Secret key → `CLERK_SECRET_KEY`
2. Paste both values into `.env` and `.env.local`.
3. Restart both the frontend and backend so the new keys load.

## 5. Validation Steps
1. Run `npm ls @clerk/shared` and confirm only one version (3.36.x) is installed.
2. Load the app and check the browser network tab. There should be **zero** `/api/*` requests until Clerk reports `isLoaded && isSignedIn`.
3. Trigger the E2E workflow with the exported cookie:
   ```cmd
   set CLERK_TEST_SESSION_COOKIE=<cookie>
   npx cypress run --spec e2e/atomic-workflow.cy.ts
   ```
4. If Cypress cannot authenticate, re-check that the cookie is still valid and that the `Application` domain matches `localhost:5173`.

## 6. Troubleshooting
- **Session cookie missing:** ensure you are looking at the correct domain (`http://localhost:5173`). Cookies stored under `127.0.0.1` are not interchangeable.
- **Metadata not persisted:** verify the backend log shows `profiles` upsert success; if not, run the Supabase schema script then `scripts/seed-dev.sql`.
- **Clerk dependency mismatch:** rerun `npm install` after removing `node_modules` and confirm overrides remain in `package.json`.
