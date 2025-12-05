# Phase 1 Validation & Tracking Checklist

## Pre-Execution Validation

### ✅ Code Hardening Complete (9.2/10)
- [x] SVG path error tracing (`ensurePath` with console.error)
- [x] Nullable email schema (`profiles.email` nullable)
- [x] Health endpoint seeding check (`/api/health` returns 503 if unseeded)
- [x] React IndexedDB check (non-blocking, passive banner)
- [x] Context-aware errors (`syncError` state in AppContext)
- [x] Clerk dev warnings suppressed

### ❌ Tracking Measures Missing
**BLOCKER:** No analytics/telemetry tracking Phase 1 fixes in production

**Required Before Execution:**
1. **Event Tracking Infrastructure**
   - [ ] Add lightweight event tracking utility
   - [ ] Track critical workflow transitions
   - [ ] Monitor error recovery actions
   
2. **Metrics to Track** (Phase 1 specific):
   - [ ] SVG render failures (should be 0)
   - [ ] Auth readiness violations (premature API calls)
   - [ ] Profile sync failures (401/403/404 responses)
   - [ ] IndexedDB availability rate
   - [ ] Onboarding completion time (target <15s)

---

## Tracking Implementation Plan

### 1. Create Event Tracking Utility
**File:** `src/lib/tracking.ts`

```typescript
// Lightweight tracking without external dependencies
interface TrackingEvent {
  event: string;
  properties?: Record<string, any>;
  timestamp: number;
}

const events: TrackingEvent[] = [];

export function trackEvent(event: string, properties?: Record<string, any>) {
  const tracking: TrackingEvent = {
    event,
    properties,
    timestamp: Date.now(),
  };
  
  events.push(tracking);
  
  // Log to console in dev
  if (import.meta.env.MODE === 'development') {
    console.log('[Track]', event, properties);
  }
  
  // Send to backend in production
  if (import.meta.env.MODE === 'production') {
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tracking),
      credentials: 'include',
    }).catch(() => {
      // Silent fail - don't break UX for analytics
    });
  }
}

export function getTrackedEvents() {
  return [...events];
}

export function clearTrackedEvents() {
  events.length = 0;
}
```

### 2. Add Tracking to Critical Paths

**AppContext.tsx:**
```typescript
import { trackEvent } from '@/lib/tracking';

// In refreshData
if (!isLoaded) {
  trackEvent('auth_not_ready', { caller: 'refreshData' });
  return;
}

// After successful sync
trackEvent('profile_sync_success', { userId: clerkUser.id });

// On profile fetch error
trackEvent('profile_fetch_error', { 
  status: resp.status, 
  recovery: issue.recovery 
});
```

**PhoenixMascot.tsx:**
```typescript
import { trackEvent } from '@/lib/tracking';

// In color validation
if (!colors.primary || !colors.secondary || !colors.accent) {
  trackEvent('phoenix_render_error', { colors });
  console.error('Invalid colors for PhoenixMascot:', colors);
  return null;
}
```

**App.tsx:**
```typescript
import { trackEvent } from '@/lib/tracking';

// In IndexedDB health check
if (!indexedDBAvailable) {
  trackEvent('indexeddb_unavailable', { error: err.message });
}
```

**Onboarding.tsx:**
```typescript
import { trackEvent } from '@/lib/tracking';

// Track onboarding start
useEffect(() => {
  trackEvent('onboarding_started');
}, []);

// Track onboarding completion
const handleSubmit = async () => {
  const startTime = Date.now();
  // ... onboarding logic
  trackEvent('onboarding_completed', { 
    duration: Date.now() - startTime,
    preferences 
  });
};
```

### 3. Backend Tracking Endpoint

**File:** `backend/routes/analytics.js`

```javascript
import express from 'express';
const router = express.Router();

// Simple in-memory store (use Redis/Postgres in production)
const events = [];

router.post('/track', (req, res) => {
  const { event, properties, timestamp } = req.body;
  
  events.push({
    event,
    properties,
    timestamp,
    userId: req.auth?.userId || 'anonymous',
  });
  
  // Log to console (replace with proper logging service)
  console.log('[Analytics]', event, properties);
  
  res.json({ success: true });
});

router.get('/events', (req, res) => {
  // Dev endpoint to view tracked events
  res.json({ events: events.slice(-100) }); // Last 100 events
});

export default router;
```

**Add to server.js:**
```javascript
import analyticsRoutes from './routes/analytics.js';
app.use('/api/analytics', analyticsRoutes);
```

---

## Testing Strategy Alignment

### Unit Tests (Required Before Execution)

**Test:** `src/utils/svg.test.ts`
```typescript
import { ensurePath } from './svg';

describe('ensurePath', () => {
  it('returns M0 0 for undefined input', () => {
    expect(ensurePath(undefined)).toBe('M0 0');
  });
  
  it('returns M0 0 for null input', () => {
    expect(ensurePath(null)).toBe('M0 0');
  });
  
  it('returns M0 0 for empty string', () => {
    expect(ensurePath('')).toBe('M0 0');
  });
  
  it('returns M0 0 for invalid path command', () => {
    expect(ensurePath('invalid')).toBe('M0 0');
  });
  
  it('preserves valid path', () => {
    expect(ensurePath('M10 20 L30 40')).toBe('M10 20 L30 40');
  });
  
  it('logs error for invalid input', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    ensurePath(123 as any);
    expect(consoleSpy).toHaveBeenCalledWith(
      '[ensurePath] Invalid input type:',
      'number',
      'value:',
      123
    );
    consoleSpy.mockRestore();
  });
});
```

**Test:** `src/contexts/AppContext.test.tsx`
```typescript
import { render, waitFor } from '@testing-library/react';
import { AppProvider } from './AppContext';
import { useClerkUser } from '@clerk/clerk-react';

jest.mock('@clerk/clerk-react');

describe('AppContext', () => {
  it('does not fetch profile when Clerk not loaded', async () => {
    (useClerkUser as jest.Mock).mockReturnValue({
      isLoaded: false,
      isSignedIn: false,
      user: null,
    });
    
    const fetchSpy = jest.spyOn(global, 'fetch');
    render(<AppProvider><div>Test</div></AppProvider>);
    
    await waitFor(() => {
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
  
  it('calls /api/user/sync before profile fetch', async () => {
    (useClerkUser as jest.Mock).mockReturnValue({
      isLoaded: true,
      isSignedIn: true,
      user: { id: 'test-user' },
    });
    
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ user: {} }),
    } as Response);
    
    render(<AppProvider><div>Test</div></AppProvider>);
    
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith('/api/user/sync', expect.any(Object));
    });
  });
});
```

### Integration Tests (Required)

**Test:** `tests/profile-sync.integration.test.js`
```javascript
const request = require('supertest');
const app = require('../backend/server');

describe('Profile Sync Integration', () => {
  it('POST /api/user/sync creates profile if missing', async () => {
    // Mock Clerk auth
    const res = await request(app)
      .post('/api/user/sync')
      .set('Authorization', 'Bearer test-token')
      .expect(200);
    
    expect(res.body.profile).toBeDefined();
    expect(res.body.profile.onboardingComplete).toBe(false);
  });
  
  it('GET /api/health returns 503 if routines table empty', async () => {
    // Assume DB is unseeded
    const res = await request(app)
      .get('/api/health')
      .expect(503);
    
    expect(res.body.status).toBe('unseeded');
    expect(res.body.error).toContain('npm run seed');
  });
});
```

### E2E Tests (Cypress - Must Pass)

**Run:** `e2e/atomic-workflow.cy.ts`

**Validation Checklist:**
- [ ] Landing page loads without console errors
- [ ] Onboarding saves preferences to Supabase
- [ ] Clerk auth completes without "Session expired" loop
- [ ] Home page renders with 0 SVG errors
- [ ] Profile data persists across page refresh
- [ ] Onboarding completion time <15s

**Additional E2E Test:** `e2e/phase1-validation.cy.ts`

```typescript
describe('Phase 1 Fix Validation', () => {
  beforeEach(() => {
    cy.clearCookies();
    cy.clearLocalStorage();
  });

  it('shows passive banner when IndexedDB unavailable', () => {
    // Mock IndexedDB failure
    cy.visit('/', {
      onBeforeLoad(win) {
        delete win.indexedDB;
      },
    });
    
    cy.contains('IndexedDB unavailable').should('be.visible');
  });

  it('renders Phoenix without SVG errors', () => {
    cy.visit('/');
    
    // Check console for SVG errors
    cy.window().then((win) => {
      const errors = [];
      const originalError = win.console.error;
      win.console.error = (...args) => {
        errors.push(args.join(' '));
        originalError(...args);
      };
      
      cy.wait(2000); // Let Phoenix animate
      cy.wrap(errors).should('not.include.match', /path.*undefined/i);
    });
  });

  it('health endpoint returns seeding status', () => {
    cy.request('/api/health').then((resp) => {
      expect(resp.status).to.be.oneOf([200, 503]);
      if (resp.status === 503) {
        expect(resp.body.error).to.include('seed');
      }
    });
  });
});
```

---

## Test Execution Order

### Automated Gate
```bash
npm run validate:phase1
# Runs schema check + /api/health ping + critical unit tests
```

### 1. Unit Tests (Local)
```bash
# Create test files first
npm test -- src/utils/svg.test.ts
npm test -- src/contexts/AppContext.test.tsx

# Target: 100% pass, <30s runtime
```

### 2. Integration Tests (Local + Backend)
```bash
# Start backend
npm --prefix backend run dev

# Run integration tests
npm run test:integration

# Target: 100% pass, <60s runtime
```

### 3. E2E Tests (Full Stack)
```bash
# Start both servers
npm run dev:both

# Run Cypress
npx cypress run --spec "e2e/atomic-workflow.cy.ts,e2e/phase1-validation.cy.ts"

# Target: 100% pass, <120s runtime
```

---

## Success Criteria (Phase 1 Testing)

### Code Quality
- [x] All TypeScript/ESLint errors resolved
- [ ] Unit tests: 100% pass, >80% coverage for utils
- [ ] Integration tests: 100% pass
- [ ] E2E tests: 100% pass (atomic workflow + Phase 1 validation)

### Performance
- [ ] Onboarding completion time: <15s (p95)
- [ ] API response time: <500ms (p95)
- [ ] Zero SVG render errors across 100 navigations
- [ ] Zero premature API calls (before `isLoaded`)

### Reliability
- [ ] Health check fails gracefully if unseeded
- [ ] IndexedDB failure shows banner, doesn't block app
- [ ] Profile sync errors show actionable recovery
- [ ] Email-less OAuth signups work (nullable email)

### Tracking
- [ ] All critical events tracked (onboarding, sync, errors)
- [ ] Event log accessible via `/api/analytics/events` (dev)
- [ ] Console logs events in development mode
- [ ] Zero tracking failures block user workflows

---

## Execution Blockers

**MUST COMPLETE BEFORE PHASE 2:**

1. **Implement tracking infrastructure**
   - Create `src/lib/tracking.ts`
   - Add `backend/routes/analytics.js`
   - Integrate tracking into AppContext, Phoenix, Onboarding

2. **Write and run unit tests**
   - `src/utils/svg.test.ts`
   - `src/contexts/AppContext.test.tsx`
   - Target: 100% pass

3. **Write and run integration tests**
   - `tests/profile-sync.integration.test.js`
   - Target: 100% pass

4. **Run E2E validation**
   - Execute `e2e/atomic-workflow.cy.ts`
   - Execute `e2e/phase1-validation.cy.ts`
   - Target: 100% pass

5. **Complete manual tasks**
   - [ ] Apply email nullable migration
   - [ ] Seed development database
   - [ ] Smoke test complete workflow

---

## Post-Validation Actions

### If All Tests Pass
1. Update `docs/tests-tracking.md` with successful run
2. Tag commit: `git tag phase1-validated`
3. Proceed to Phase 2 execution

### If Tests Fail
1. Document failures in `docs/tests-tracking.md`
2. Create issue for each failure
3. Fix and re-run tests
4. Do NOT proceed to Phase 2 until 100% pass

---

## Estimated Timeline

- **Tracking Implementation:** 45 minutes
- **Unit Tests:** 30 minutes
- **Integration Tests:** 20 minutes
- **E2E Tests:** 15 minutes (run time)
- **Manual Validation:** 30 minutes

**Total:** ~2.5 hours before Phase 2 execution

---

## Tracking Dashboard (Development)

**Endpoint:** `GET /api/analytics/events`

**Sample Response:**
```json
{
  "events": [
    {
      "event": "onboarding_started",
      "timestamp": 1733097600000,
      "userId": "user_abc123"
    },
    {
      "event": "profile_sync_success",
      "properties": { "userId": "user_abc123" },
      "timestamp": 1733097612000,
      "userId": "user_abc123"
    },
    {
      "event": "onboarding_completed",
      "properties": { 
        "duration": 12000,
        "preferences": {...}
      },
      "timestamp": 1733097612000,
      "userId": "user_abc123"
    }
  ]
}
```

**Key Metrics to Monitor:**
- Onboarding completion rate: (completed / started) * 100
- Average onboarding duration: sum(duration) / count
- SVG error rate: (phoenix_render_error / total_renders) * 100
- IndexedDB availability: (total - indexeddb_unavailable) / total * 100
