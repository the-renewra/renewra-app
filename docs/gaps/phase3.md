# Gap Analysis - Phase 3 (Production Deployment)

## Overview
Phase 3 focuses on production deployment, monitoring, and launch readiness. All Phase 1 & 2 fixes are prerequisite.

**Prerequisites:**
- ✅ Phase 1 complete (critical fixes, backend sync, core features working)
- ✅ Phase 2 complete (UX polish, stability, profile sync, streaks)
- ✅ Manual validations complete (schema migration, seeding, E2E tests passing)

**Target Rating:** 9.6/10 → 9.8/10 (production-grade)

---

## Phase 3: Production Deployment & Monitoring

### 1. Environment Variables Validation
- [ ] **Plan:** Create `.env.example` with all required variables, add validation on app startup
- [ ] **Backend:** Add startup check that fails fast if critical env vars missing
- [ ] **Frontend:** Add runtime check for `VITE_CLERK_PUBLISHABLE_KEY` (already implemented)
- [ ] **Impact:** Prevents silent failures in production due to missing config
- **Vitality:** 9/10 (prevents deployment accidents)
- **ETA:** 10 minutes

**Implementation:**
```javascript
// backend/server.js - Add at top
const REQUIRED_ENV = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'CLERK_SECRET_KEY',
  'FRONTEND_URL'
];

const missing = REQUIRED_ENV.filter(key => !process.env[key]);
if (missing.length > 0) {
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
  console.error('See .env.example for reference');
  process.exit(1);
}
```

**`.env.example`:**
```bash
# Backend
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
CLERK_SECRET_KEY=sk_test_xxxxx
FRONTEND_URL=http://localhost:8080

# Frontend (.env in root)
VITE_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
VITE_SENTRY_DSN=https://xxxxx@sentry.io/xxxxx (optional)
```

**Acceptance:**
- Start backend without `.env` → process exits with clear error
- `.env.example` committed to repo (actual `.env` in `.gitignore`)
- Deploy to staging fails gracefully if env vars not set

---

### 2. Production Build & Bundle Optimization
- [ ] **Plan:** Configure Vite for optimal production bundle size
- [ ] **Codebase:** Add code splitting, lazy loading for routes, tree shaking
- [ ] **Validation:** Run Lighthouse audit, target score >90
- [ ] **Impact:** Faster initial load, better SEO, lower hosting costs
- **Vitality:** 7/10 (performance critical for user retention)
- **ETA:** 20 minutes

**Vite Config Updates:**
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui': ['@radix-ui/react-dialog', '@radix-ui/react-toast'],
          'clerk': ['@clerk/clerk-react'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
});
```

**Lazy Loading Routes:**
```tsx
// src/App.tsx
const Home = lazy(() => import('./pages/Home'));
const Progress = lazy(() => import('./pages/Progress'));
const Rewards = lazy(() => import('./pages/Rewards'));

<Suspense fallback={<LoadingScreen />}>
  <Routes>
    <Route path="/home" element={<Home />} />
    {/* ... */}
  </Routes>
</Suspense>
```

**Acceptance:**
- `npm run build` completes without errors
- Bundle size <500KB (gzipped)
- Lighthouse Performance score >90
- Initial load time <2s on 3G

---

### 3. Backend Deployment (Render/Railway)
- [ ] **Plan:** Deploy Express backend to Render.com or Railway.app
- [ ] **Manual:** Create service, configure environment variables
- [ ] **Validation:** Health check endpoint returns 200 OK
- [ ] **Impact:** Backend accessible at stable production URL
- **Vitality:** 10/10 (required for production)
- **ETA:** 15 minutes (manual)

**Render.com Setup:**
1. Connect GitHub repo
2. Service type: Web Service
3. Build command: `cd backend && npm install`
4. Start command: `cd backend && node server.js`
5. Environment variables: Paste from `.env`
6. Deploy

**Railway.app Alternative:**
1. `railway login`
2. `railway init` (select backend folder)
3. `railway up` (deploys automatically)
4. Set env vars via dashboard

**Acceptance:**
- Visit `https://your-backend.onrender.com/api/health`
- Response: `{"status":"ok","timestamp":...}`
- CORS allows frontend domain
- Clerk webhook endpoint accessible (if configured)

---

### 4. Frontend Deployment (Vercel/Netlify)
- [ ] **Plan:** Deploy Vite frontend to Vercel or Netlify
- [ ] **Manual:** Connect repo, configure build settings
- [ ] **Validation:** App loads at production URL, all features work
- [ ] **Impact:** Frontend accessible at stable production URL
- **Vitality:** 10/10 (required for production)
- **ETA:** 10 minutes (manual)

**Vercel Setup:**
1. Import GitHub repo
2. Framework: Vite
3. Build command: `npm run build`
4. Output directory: `dist`
5. Environment variables: Add `VITE_*` variables
6. Deploy

**Netlify Alternative:**
1. `netlify deploy --prod`
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Environment variables via dashboard

**Acceptance:**
- Visit `https://your-app.vercel.app`
- Complete full workflow: Landing → Onboarding → Auth → Home
- API calls route to production backend
- No CORS errors, no auth failures

---

### 5. Error Monitoring (Sentry Integration)
- [ ] **Plan:** Set up Sentry project for production error tracking
- [ ] **Manual:** Create Sentry account, get DSN, add to env vars
- [ ] **Codebase:** Sentry already integrated in `main.tsx` (conditional on `VITE_SENTRY_DSN`)
- [ ] **Impact:** Real-time error alerts, stack traces, user context
- **Vitality:** 8/10 (critical for production debugging)
- **ETA:** 15 minutes (manual)

**Sentry Setup:**
1. Create account at sentry.io
2. New project → Select "React"
3. Copy DSN: `https://xxxxx@sentry.io/xxxxx`
4. Add to `.env`: `VITE_SENTRY_DSN=...`
5. Deploy frontend

**Backend Sentry (Optional):**
```javascript
// backend/server.js
import * as Sentry from '@sentry/node';

if (process.env.SENTRY_DSN) {
  Sentry.init({ dsn: process.env.SENTRY_DSN });
}

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

**Acceptance:**
- Trigger test error in production
- See error in Sentry dashboard within 30s
- Error includes stack trace, user ID, breadcrumbs
- Email alert sent to team

---

### 6. Rate Limiting & Security Headers
- [ ] **Plan:** Add rate limiting to prevent API abuse, configure security headers
- [ ] **Backend:** Use `express-rate-limit` middleware
- [ ] **Headers:** Add helmet.js security headers (already included)
- [ ] **Impact:** Protects against DDoS, brute force attacks
- **Vitality:** 6/10 (security hardening, not urgent at launch)
- **ETA:** 15 minutes

**Implementation:**
```javascript
// backend/server.js
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later.',
});

app.use('/api/', limiter);
```

**Acceptance:**
- Send 101 requests in 15min → get 429 response
- Normal usage not affected
- Helmet headers present in responses (CSP, XSS, etc.)

---

### 7. Database Backups & Recovery Plan
- [ ] **Plan:** Configure automated Supabase backups, document recovery process
- [ ] **Manual:** Enable Point-in-Time Recovery (PITR) in Supabase dashboard
- [ ] **Documentation:** Add recovery runbook to `docs/`
- [ ] **Impact:** Protects user data from accidental deletion, schema changes
- **Vitality:** 7/10 (insurance policy, not urgent)
- **ETA:** 10 minutes (manual)

**Supabase Backup Configuration:**
1. Dashboard → Settings → Database
2. Enable "Point-in-Time Recovery" (paid plans only)
3. Verify daily automated backups
4. Test restore from backup (clone to staging)

**Recovery Runbook:**
```markdown
# Database Recovery Procedure

## Scenario 1: Accidental Table Drop
1. Go to Supabase Dashboard → Database → Backups
2. Select backup from before incident
3. Restore to new database
4. Compare schemas, copy missing data
5. Update `SUPABASE_URL` in env vars
6. Redeploy backend

## Scenario 2: Data Corruption
1. Export affected table to CSV
2. Fix data locally (SQL/script)
3. Truncate table: `TRUNCATE table_name CASCADE;`
4. Import cleaned CSV
5. Verify via sample queries
```

**Acceptance:**
- Daily backups visible in Supabase dashboard
- Test restore completes in <5min
- Runbook documented and tested

---

### 8. Performance Monitoring (Vercel Analytics)
- [ ] **Plan:** Enable Vercel Analytics for Web Vitals tracking
- [ ] **Manual:** Enable in Vercel dashboard (free on Pro plan)
- [ ] **Impact:** Track Core Web Vitals (LCP, FID, CLS), user sessions
- **Vitality:** 5/10 (nice-to-have data, not blocking)
- **ETA:** 5 minutes (manual)

**Setup:**
1. Vercel Dashboard → Project → Analytics
2. Enable Web Analytics
3. Add `<Analytics />` component (Vercel auto-injects)

**Metrics to Track:**
- **LCP (Largest Contentful Paint):** <2.5s
- **FID (First Input Delay):** <100ms
- **CLS (Cumulative Layout Shift):** <0.1
- **TTFB (Time to First Byte):** <600ms

**Acceptance:**
- See real user data in Vercel Analytics dashboard
- Web Vitals meet targets for >75% of sessions
- Track page views, unique visitors, bounce rate

---

### 9. DNS & Custom Domain Setup
- [ ] **Plan:** Configure custom domain (optional, e.g., renewra.app)
- [ ] **Manual:** Purchase domain, add DNS records in Vercel/Netlify
- [ ] **SSL:** Auto-provisioned by hosting platform
- [ ] **Impact:** Professional branding, easier to share
- **Vitality:** 3/10 (branding, not functional)
- **ETA:** 20 minutes (manual)

**Vercel Custom Domain:**
1. Buy domain (Namecheap, Google Domains, etc.)
2. Vercel Dashboard → Domains → Add
3. Enter domain name
4. Add DNS records provided by Vercel to domain registrar
5. Wait for propagation (5-30min)

**Acceptance:**
- Visit `https://renewra.app` → app loads
- SSL certificate valid (green padlock)
- `www` subdomain redirects to apex domain

---

### 10. Launch Checklist & Smoke Tests
- [ ] **Plan:** Run final pre-launch checklist, execute smoke tests
- [ ] **Manual:** Test all critical flows in production
- [ ] **Impact:** Catch last-minute issues before public launch
- **Vitality:** 10/10 (final gate before launch)
- **ETA:** 30 minutes (manual)

**Pre-Launch Checklist:**
- [ ] Backend health check returns 200 OK
- [ ] Frontend loads without console errors
- [ ] Clerk sign-up flow works (test with new account)
- [ ] Onboarding saves preferences to Supabase
- [ ] Dashboard shows routines from production DB
- [ ] Complete routine → XP/Sparks increase
- [ ] Redeem reward → Sparks deducted
- [ ] Logout → Login → data persists
- [ ] Sentry receives test error
- [ ] Performance: Lighthouse score >90
- [ ] Mobile: Test on iOS/Android (responsive design)

**Smoke Test Script:**
```bash
# Run against production URLs
curl https://your-backend.onrender.com/api/health
# Expected: {"status":"ok","timestamp":...}

curl https://your-backend.onrender.com/api/routine \
  -H "Authorization: Bearer $CLERK_TOKEN"
# Expected: {"routines": [...]}
```

**Acceptance:**
- All checklist items pass
- Zero critical errors in Sentry
- Team approval to launch

---

## Phase 3 Status: 🔄 READY TO EXECUTE

### Automated Tasks (Execute via Agent)
- [ ] **Task #1:** Add environment variable validation to backend
- [ ] **Task #2:** Configure Vite production build with code splitting
- [ ] **Task #6:** Add rate limiting middleware to backend

### Manual Tasks (Delegate)
- [ ] **Task #3:** Deploy backend to Render/Railway
- [ ] **Task #4:** Deploy frontend to Vercel/Netlify
- [ ] **Task #5:** Set up Sentry error monitoring
- [ ] **Task #7:** Configure Supabase backups
- [ ] **Task #8:** Enable Vercel Analytics
- [ ] **Task #9:** Set up custom domain (optional)
- [ ] **Task #10:** Execute launch checklist and smoke tests

---

## Remaining Actions (Post-Implementation)

### Deployment (P0) - Execute to Go Live
*Required for production launch*

| # | Action | Vitality | Owner | ETA | Blocker Risk |
|---|--------|----------|-------|-----|--------------|
| 1 | **Env vars validation** | 9/10 | Auto | 10min | Silent failures in prod (crash risk) |
| 2 | **Production build optimization** | 7/10 | Auto | 20min | Slow load times (user churn) |
| 3 | **Backend deployment** | 10/10 | Manual | 15min | No backend (app unusable) |
| 4 | **Frontend deployment** | 10/10 | Manual | 10min | No frontend (app inaccessible) |
| 5 | **Sentry setup** | 8/10 | Manual | 15min | No error visibility (debug nightmare) |
| 6 | **Rate limiting** | 6/10 | Auto | 15min | API abuse (cost spike) |

### Operations (P1) - Execute Post-Launch
*Ensures long-term stability*

| # | Action | Vitality | Owner | ETA |
|---|--------|----------|-------|-----|
| 7 | **Database backups** | 7/10 | Manual | 10min |
| 8 | **Performance monitoring** | 5/10 | Manual | 5min |
| 9 | **Custom domain** | 3/10 | Manual | 20min |
| 10 | **Launch checklist** | 10/10 | Manual | 30min |

---

## Automated Fixes to Execute

### Priority Queue (Execute in Order)
1. **Env Vars Validation** (P0, 10min) - Prevents config errors
2. **Production Build** (P0, 20min) - Optimizes performance
3. **Rate Limiting** (P1, 15min) - Security hardening

**Total Automated Time:** ~45 minutes

---

## Manual Task Delegation

### Critical Path (Execute in Order)

1. **Deploy Backend**
   - Platform: Render.com (recommended) or Railway.app
   - Connect GitHub repo
   - Set environment variables from `.env`
   - Deploy and verify health endpoint
   - **Blocker:** Frontend can't connect to backend until this completes

2. **Deploy Frontend**
   - Platform: Vercel (recommended) or Netlify
   - Connect GitHub repo
   - Set `VITE_*` environment variables
   - Update `FRONTEND_URL` in backend `.env` to match
   - **Blocker:** App inaccessible until this completes

3. **Configure Sentry**
   - Create Sentry project
   - Add DSN to frontend/backend `.env`
   - Redeploy both services
   - Trigger test error to verify
   - **Blocker:** No error monitoring without this

4. **Execute Launch Checklist**
   - Run smoke tests against production URLs
   - Test all critical user flows
   - Verify Sentry, analytics, backups
   - Get team approval
   - **Blocker:** Don't launch publicly without this validation

---

## Deployment Timeline

### Day 1: Automated Tasks + Backend Deploy
- **Morning (2h):** Execute automated tasks (#1, #2, #6)
- **Afternoon (1h):** Deploy backend to Render, verify health
- **Evening:** Test backend endpoints with Postman/curl

### Day 2: Frontend Deploy + Monitoring
- **Morning (1h):** Deploy frontend to Vercel
- **Afternoon (2h):** Configure Sentry, test error tracking
- **Evening:** Run smoke tests, fix any issues

### Day 3: Final Validation + Launch
- **Morning (1h):** Execute launch checklist
- **Afternoon:** Team review, final approvals
- **Evening:** Public announcement, monitor first users

**Total Time to Production:** 3 days (with buffer for issues)

---

## Success Criteria

**Phase 3 (Production Deployment) completion checklist:**

### Technical
- [ ] Backend live at `https://your-backend.onrender.com`
- [ ] Frontend live at `https://your-app.vercel.app` (or custom domain)
- [ ] All environment variables configured correctly
- [ ] Sentry error tracking active
- [ ] Database backups enabled
- [ ] Rate limiting active
- [ ] SSL certificates valid
- [ ] CORS configured for production URLs

### Functional
- [ ] Health endpoint returns 200 OK
- [ ] Full user workflow passes (Landing → Onboarding → Home → Complete Routine)
- [ ] Data persists across sessions
- [ ] No console errors on production
- [ ] Mobile responsive (tested on iOS/Android)
- [ ] Lighthouse score >90

### Operational
- [ ] Team has access to Sentry dashboard
- [ ] Monitoring alerts configured
- [ ] Recovery runbook documented
- [ ] Deployment process documented
- [ ] Rollback plan tested

---

## Rollback Strategy

### If Backend Deployment Fails
1. Check logs: `render logs tail` or Railway dashboard
2. Verify environment variables are set
3. Test locally with production env vars
4. Redeploy with fixed config
5. **Fallback:** Use local backend temporarily, fix and redeploy

### If Frontend Deployment Fails
1. Check build logs in Vercel/Netlify dashboard
2. Test `npm run build` locally
3. Verify `VITE_*` env vars set
4. Clear cache and redeploy
5. **Fallback:** Use preview deployment URL, fix and promote

### If Critical Bug Found Post-Launch
1. Roll back to previous deployment (Vercel/Render have instant rollback)
2. Fix bug in development
3. Test fix thoroughly
4. Redeploy with fix
5. Monitor Sentry for new errors

---

## Post-Launch Monitoring (First 48 Hours)

### Metrics to Watch
1. **Error Rate:** <1% of requests (Sentry)
2. **Response Time:** <500ms p95 (backend logs)
3. **Uptime:** >99.5% (Vercel/Render status)
4. **User Engagement:** >70% onboarding completion
5. **Performance:** LCP <2.5s, FID <100ms (Vercel Analytics)

### Alert Thresholds
- **Critical:** Error rate >5% → Page team immediately
- **Warning:** Response time >1s → Investigate within 1h
- **Info:** Unusual traffic spike → Monitor closely

### Daily Standup Questions (First Week)
1. Any Sentry errors in last 24h? What's the trend?
2. Performance metrics meeting SLOs?
3. User feedback received? Common issues?
4. Any deployment needed (hotfix, feature)?
5. Backup/monitoring systems healthy?

---

## Outcome Target

**Phase 3 (Production Deployment) aims for 100% deployment readiness.**

**Expected Impact:**
1. **Public Accessibility:** App live at stable production URLs
2. **Error Visibility:** All production errors tracked in Sentry
3. **Performance:** Sub-2s load times, >90 Lighthouse score
4. **Reliability:** 99.5% uptime, <1% error rate
5. **Scalability:** Backend can handle 100+ concurrent users

**Success Criteria:**
- All P0 deployment tasks complete (backend, frontend, monitoring)
- Launch checklist passes with zero critical issues
- Team confident in production stability
- App rating: 9.6/10 → 9.8/10 (production-grade)

**Public Launch:** After Phase 3 completion, app is ready for public announcement and user acquisition.
