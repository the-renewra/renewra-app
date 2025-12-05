# Reset-Thrive: Project Overview

## Historical Timeline

### November 27, 2023 - Initial Backend Architecture
- **Decision:** Express.js backend with MongoDB/Mongoose
- **Scope:** User auth, routines, rewards, leaderboard endpoints
- **Status:** Scaffolded but never fully implemented
- **Gap:** MongoDB integration incomplete, no persistence layer active

### November 28-30, 2023 - First Pivot
- **Issue:** Mongoose dependency causing backend crashes
- **Decision:** Remove MongoDB, pivot to Supabase (PostgreSQL) + Clerk auth
- **Rationale:** Modern stack, better dev experience, handles auth/DB separately
- **Files Modified:** `backend/server.js`, `backend/routes/user.js`

### December 1, 2025 - Critical MVP Recovery Session
- **Crisis:** Infinite loading screens, session errors, completely broken auth flow
- **Root Causes Identified:**
  1. Race condition: Frontend calling APIs before Clerk session ready
  2. Missing Supabase profiles: Clerk users authenticated but no DB row
  3. Middleware blocking: `requireAuth` preventing graceful 401 responses
  4. SVG crashes: PhoenixMascot rendering with null data during errors
  5. Proxy misconfiguration: Vite unable to reach backend on localhost
  
- **Solutions Applied:**
  1. Added `isLoaded && isSignedIn` guards to all AppContext API calls
  2. Created `/api/user/sync` endpoint for idempotent profile creation
  3. Removed `requireAuth` from `/api/user` routes, moved auth checks inline
  4. Added defensive rendering to PhoenixMascot (null checks)
  5. Changed proxy from `localhost` to `127.0.0.1` to fix IPv6 conflicts
  
- **Rating Evolution:** 6/10 → 7.5/10 → 7.8/10 (current target: 9/10)

### December 1-2, 2025 - Onboarding Polish & E2E
- **Added:** Exponential backoff polling (≤15s) for `onboardingComplete` sync
- **Added:** IndexedDB health check with graceful degradation banner
- **Added:** Real-auth Cypress E2E test (`e2e/atomic-workflow.cy.ts`)
- **Updated:** Documentation (`.github/copilot-instructions.md`, `docs/mvp-user-workflow.md`)
- **Status:** Backend routes fixed, frontend hardened, awaiting integration test

---

## Current State

### ✅ Working
- Backend `/api/health` endpoint (always returns 200 OK)
- Vite proxy forwarding `/api` to backend on `127.0.0.1:5000`
- Clerk authentication (sign-in/sign-up flows)
- Supabase `profiles` table with schema: `id`, `email`, `preferences`, `onboardingComplete`
- Landing page → Onboarding → Clerk Auth navigation
- WorkflowGate enforcing atomic routing
- Global error boundaries with escape UI (Retry/Re-onboard/Logout)
- Defensive SVG rendering (no crashes on null data)

### ❌ Broken / Incomplete
1. **Session Hydration:** "Session expired or failed to load user" after Clerk login
   - **Cause:** Missing `/api/user/sync` call in AppContext before profile fetch
   - **Vitality:** 10/10 (blocks entire post-auth workflow)
   
2. **Routines Persistence:** No backend endpoints for creating/fetching routines
   - **Files:** `backend/routes/routine.js` exists but unimplemented
   - **Vitality:** 9/10 (core feature missing)
   
3. **Rewards Persistence:** No backend endpoints for unlocking/fetching rewards
   - **Files:** `backend/routes/rewards.js` exists but unimplemented
   - **Vitality:** 8/10 (gamification broken)
   
4. **IndexedDB Integration:** Offline-first architecture not fully connected
   - **Status:** Health check added, but CRUD operations unused
   - **Vitality:** 4/10 (nice-to-have, Supabase-first works)
   
5. **React Router Warnings:** Future flag warnings in console
   - **Impact:** UI noise, no functional impact
   - **Vitality:** 2/10 (cosmetic)

### 🔶 Warnings / Tech Debt
- Onboarding route duplicates `/sync` logic (can consolidate)
- No rate limiting on backend endpoints
- No database migrations or seed data
- Environment variables not validated on startup
- No production build tested

---

## Goals

### Primary Objective
**Launch a fully functional MVP** of Renewra: A seasonal life-reset PWA with gamified routines, rewards, and progress tracking.

### Core User Workflow (Target)
```
Landing Page → Onboarding (5 questions) → Clerk Auth (sign-in/up) → 
Dashboard (Home) → Complete Routines → Earn Sparks/XP → 
Unlock Rewards → Track Progress → Share Achievements
```

### MVP Feature Set
1. **Onboarding:** 5-question quiz (cycle, focus, intensity, time, name)
2. **Authentication:** Clerk-powered sign-in/sign-up
3. **Dashboard:** Show 3-5 micro-routines (10-min tasks)
4. **Routine Completion:** Award XP, Sparks, update streaks
5. **Rewards:** Redeem Sparks for themes, badges, avatars
6. **Progress:** Display level, streak, mascot, seasonal stats
7. **Social:** Share badges via Web Share API

### Non-MVP (Post-Launch)
- Leaderboards / social features
- AI-powered routine suggestions
- Multi-language support
- Advanced analytics

---

## Prioritized Gaps (Vitality: 1-10)

| #  | Gap                          | Vitality | Impact                          | ETA   |
|----|------------------------------|----------|---------------------------------|-------|
| 1  | Session hydration fix        | 10       | Blocks all post-auth workflows  | 5 min |
| 2  | Routines backend endpoints   | 9        | Core feature unusable           | 15min |
| 3  | Rewards backend endpoints    | 8        | Gamification broken             | 10min |
| 4  | Frontend-backend integration | 9        | Data not persisting/loading     | 10min |
| 5  | IndexedDB full integration   | 4        | Offline mode incomplete         | 30min |
| 6  | React Router warnings        | 2        | Console noise                   | 2 min |
| 7  | Production build & deploy    | 7        | Can't ship without this         | 15min |
| 8  | Error monitoring setup       | 6        | No visibility in production     | 20min |
| 9  | Rate limiting                | 5        | Security gap                    | 10min |
| 10 | Seed data / demo accounts    | 3        | Better onboarding experience    | 15min |

---

## 3-Phase RAD Plan (Deploy Today)

### Phase 1: Critical Fixes (30 minutes)
**Objective:** Make the app functional end-to-end

1. **Fix Session Hydration** (5 min)
   - Add `/api/user/sync` call in `AppContext.refreshData()` before profile fetch
   - Test: Sign in with new account, verify Home page loads without errors
   
2. **Implement Routines Backend** (15 min)
   - `GET /api/user/routines` → Fetch routines from Supabase
   - `POST /api/user/routines/:id/complete` → Update completion, award XP/Sparks
   - Create `routines` table in Supabase with schema
   
3. **Implement Rewards Backend** (10 min)
   - `GET /api/user/rewards` → Fetch available/unlocked rewards
   - `POST /api/user/rewards/:id/unlock` → Deduct Sparks, mark unlocked
   - Create `rewards` table in Supabase

**Acceptance:**
- User can sign in → see dashboard → complete a routine → earn rewards → no errors

### Phase 2: Polish & Stability (20 minutes)
**Objective:** Eliminate warnings, improve UX

4. **Fix Router Warnings** (2 min)
   - Add future flags to `BrowserRouter` in `App.tsx`
   
5. **Add Loading States** (8 min)
   - Skeleton screens for Dashboard, Progress, Rewards
   - Toast notifications for all async operations
   
6. **Error Monitoring** (10 min)
   - Integrate Sentry or LogRocket for prod error tracking
   - Add custom error logging to backend

**Acceptance:**
- Clean console (no warnings)
- All loading/error states gracefully handled
- Errors tracked in external service

### Phase 3: Deploy & Validate (20 minutes)
**Objective:** Ship to production, validate workflows

7. **Production Build** (5 min)
   - Run `npm run build` for frontend
   - Test build locally with `npm run preview`
   
8. **Deploy Backend** (5 min)
   - Deploy to Render/Railway/Fly.io
   - Set environment variables (Supabase, Clerk keys)
   
9. **Deploy Frontend** (5 min)
   - Deploy to Vercel/Netlify
   - Configure custom domain if available
   
10. **E2E Validation** (5 min)
    - Run Cypress atomic workflow test
    - Manual test: Complete full user journey in prod

**Acceptance:**
- App live at production URL
- All SLOs met (see below)
- Zero critical errors in first 10 user sessions

---

## Blindspots & Risks

### Identified Blindspots
1. **Pivot Fatigue:** Multiple architecture changes (Mongo→Supabase, local→cloud) may have left orphaned code
2. **Testing Gaps:** E2E tests exist but not run regularly; no unit tests
3. **Schema Drift:** Supabase schema created manually, not version-controlled
4. **Auth Edge Cases:** What happens if Clerk is down? No fallback auth
5. **Data Migration:** No strategy for migrating user data if schema changes

### Mitigation Strategies
- **Code Audit:** Grep for unused imports, dead routes (`mongoose`, old API calls)
- **Schema Versioning:** Export current Supabase schema to `schema.sql`, commit to repo
- **Auth Fallback:** Document manual recovery process (direct Supabase access)
- **Test Automation:** Run Cypress on every push (GitHub Actions)
- **Monitoring:** Set up alerts for API errors, slow queries

---

## Service Level Objectives (SLOs)

### Performance
- **Page Load:** < 2s (landing, dashboard)
- **API Response:** < 500ms (p95)
- **Time to Interactive:** < 3s

### Reliability
- **Uptime:** 99.5% (allow ~3.6hrs downtime/month)
- **Error Rate:** < 1% of requests
- **Auth Success:** 99% of sign-in attempts

### User Experience
- **Onboarding Completion:** > 70% of users finish quiz
- **Routine Engagement:** > 50% users complete ≥1 routine/day
- **Zero Limbo Loops:** Every error state must have actionable escape

### Development
- **Deploy Time:** < 10 minutes (from commit to live)
- **Bug Fix Cycle:** < 24 hours (from report to deploy)
- **Feature Velocity:** 1 major feature/week

---

## Next Steps (Immediate)

1. **Run Phase 1 Plan** (now)
   - Fix session hydration
   - Implement routines/rewards backends
   - Test full workflow locally
   
2. **Update Documentation** (parallel)
   - Sync `.github/copilot-instructions.md` with latest fixes
   - Update `README.md` with deploy instructions
   
3. **Deploy to Staging** (after Phase 1)
   - Set up staging environment
   - Run E2E tests against staging
   
4. **Go Live** (after validation)
   - Deploy to production
   - Monitor first 100 sessions
   - Iterate based on real user feedback

---

**Last Updated:** December 2, 2025  
**Status:** Phase 1 in progress (session hydration fix applied, awaiting restart test)  
**Blocker:** None (all critical dependencies resolved)  
**Confidence:** 8/10 (one clean restart away from 9/10)
