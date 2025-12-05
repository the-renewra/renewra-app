# Single User Flow: Sign Up → Onboarding → Dashboard

## 1. Sign Up (Clerk)
- User lands on Auth page.
- User signs up or logs in via Clerk UI.
- On success, Clerk session is established and user is redirected to onboarding if not complete.
- **Required env/config:**
  - VITE_CLERK_PUBLISHABLE_KEY (frontend)
  - CLERK_SECRET_KEY (backend)
  - CLERK_JWT_KEY (backend)

## 2. Onboarding Quiz
- User is shown onboarding quiz (questions about preferences, etc).
- User answers all required questions.
- On submit, `initializeNewUser` is called:
  - Clerk user metadata is updated: `onboardingComplete: true`, preferences saved.
  - User context is refreshed.
- User is redirected to dashboard/home.
- **Required env/config:**
  - User must be authenticated (Clerk session)
  - AppContext must be available

## 3. Dashboard
- User lands on dashboard/home page.
- User state is loaded from Clerk (and backend if needed).
- User can access all main app features.
- **Required env/config:**
  - All backend integrations (Redis, OpenAI, Firebase, etc) must have valid env vars

## Expected State at Each Step
- After sign up: Clerk session exists, user is not onboarded
- After onboarding: Clerk user metadata has `onboardingComplete: true`, preferences set
- On dashboard: User context is hydrated, all features available

## Required Environment Variables
- VITE_CLERK_PUBLISHABLE_KEY
- CLERK_SECRET_KEY
- CLERK_JWT_KEY
- REDIS_URL
- OPENAI_API_KEY
- FIREBASE_CONFIG_JSON
- PORT
- NODE_ENV
- FRONTEND_URL

---
This flow will be used as the reference for all further testing and debugging.
