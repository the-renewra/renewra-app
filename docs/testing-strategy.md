# Testing Strategy (Reset-Thrive)

## Mission
Keep the seasonal-reset MVP deployable at all times by validating the end-to-end workflow (Landing → Onboarding → Clerk Auth → Dashboard → Routine/Reward persistence) with ruthless, high-signal tests. Target **<2 min wall clock**, **≥80% coverage overall**, and **100% pass on atomic workflow** before any deploy.

---

## Testing Principles
- **Vitality-Driven:** Rank tests by impact on auth, persistence, and recovery flow; defer cosmetics.
- **Fast Fail:** Abort CI on first critical failure; surface toast-to-escape UI regressions immediately.
- **PWA-Aware:** Exercise IndexedDB cache, service worker install, offline → online resync, and mobile haptics.
- **Deterministic Data:** Use Supabase seed fixtures + Clerk test accounts; reset before each suite.
- **Zero Bloat:** One assertion per failure mode; remove flaky UI waits.

---

## Coverage Matrix
| Layer | Vitality | Scope | Owner | Tooling | SLO |
|-------|----------|-------|-------|---------|-----|
| **Unit (40%)** | 8/10 | Pure functions & components (`utils/seasonalDetector`, `components/PhoenixMascot`, hooks) | Frontend | Jest + RTL + msw | <30s, 90% pass |
| **Integration (30%)** | 10/10 | AppContext + Supabase/Clerk mocks; `/api/user/*`, `/api/routine`, `/api/rewards` flows | Shared | Jest + msw + Supabase JS | <60s, catch 100% API regressions |
| **E2E (30%)** | 10/10 | Real browser journeys (Landing→Deploy) incl. offline | QA | Cypress + Supabase + Clerk session cookie | <120s, 100% pass |

---

## 1. Unit Tests
- **Targets:**
  - `utils/seasonalDetector.js` (edge dates, DST, hemispheres).
  - `PhoenixMascot.tsx`, `GlobalLoadingBar.tsx`, `WorkflowGate` logic (signed-out/in states).
  - `hooks/use-toast`, `hooks/use-mobile`, `contexts/AppContext` reducers (mock fetch).
- **Failure Modes Caught:** Null props causing crashes, incorrect season class, infinite loading due to state guard regressions.
- **Command:** `npm run test:unit` (alias for `npm test -- --runTestsByPath <pattern>`).
- **Instrumentation:** `jest.config.mjs` with `collectCoverageFrom` targeting `src/**/*.{ts,tsx}`.
- **SLO:** <30s; min 50% line coverage per file, 90% overall for utilities.

## 2. Integration Tests
- **Targets:**
  - `AppContext` hydration: Clerk mock ready → `/api/user/sync` → `/api/routine`/`/api/rewards`.
  - Routine completion: local IndexedDB + API POST → XP/Sparks increment.
  - Reward redemption: Dup redemption blocked, sparks deduction toast.
  - Offline banner: Simulate IndexedDB failure + fallback banner.
- **Implementation Notes:**
  - Use `msw` to stub backend endpoints; verify request payloads + retries/backoff.
  - Mock Supabase client via `@supabase/supabase-js` jest mock to assert SQL payloads.
  - Validate toast copy + escape actions (Re-onboard/Logout) appear on 401/403/500.
- **Command:** `npm run test:integration` (filter by `*.integration.test.ts`).
- **SLO:** <60s; zero unhandled promise rejections; must fail on any premature API call (Clerk not ready).

## 3. End-to-End (Cypress)
- **Specs:** `e2e/atomic-workflow.cy.ts`, `onboarding-auth.cy.ts`, `escape-limbo.cy.ts`.
- **Journeys:**
  1. **Atomic Workflow:** Landing → Onboarding quiz → Sign up (Clerk test cookie) → Dashboard render → Routine complete → Reward unlock → Refresh persistence.
  2. **Escape Hatch:** Force 500/401 → Ensure Retry/Re-onboard/Logout appear, no infinite spinners.
  3. **Offline Mode:** Toggle `cy.task('goOffline')` to simulate network loss; verify IndexedDB data + reconnection sync.
- **Setup:**
  - Seed Supabase with routines/rewards fixtures before run (`npm run db:seed`).
  - Inject `CLERK_TEST_SESSION_COOKIE` via Cypress env.
  - Run Vite + backend via `npm run dev` & `npm --prefix backend run dev` (or use CI services).
- **Command:** `npx cypress run --browser chrome --headless` (mobile viewport via `cy.viewport('iphone-12')`).
- **SLO:** <120s; 100% pass threshold; collects screenshots/video on failure.

---

## PWA-Specific Tests
| Scenario | Layer | Method |
|----------|-------|--------|
| IndexedDB corruption | Integration | Mock `idb` failure → ensure fallback banner | 
| Service worker install | E2E | `cy.window().then(win => win.navigator.serviceWorker)` assertion |
| Offline completion | E2E | Complete routine offline, assert queued sync on reconnect |
| Mobile haptics | Unit | Stub `navigator.vibrate`, ensure pattern called |

---

## Test Data & Environments
- **Supabase:** Use dedicated `testing` schema; run `npm run db:reset && psql -f schema.sql` + seed.
- **Clerk:** Use test instance + `CLERK_TEST_SESSION_COOKIE` (stored in GitHub Actions secrets).
- **Env Vars:** `.env.test` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` (test keys).
- **IndexedDB:** Clear via `window.__APP_CONTEXT__.clearCacheAndRefresh()` before each integration/E2E.

---

## CI / GitHub Actions
```yaml
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - name: Unit & Integration
        run: npm run test:ci -- --coverage
      - name: Cypress
        uses: cypress-io/github-action@v6
        env:
          CLERK_TEST_SESSION_COOKIE: ${{ secrets.CLERK_TEST_SESSION_COOKIE }}
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
        with:
          start: npm run dev
          wait-on: 'http://127.0.0.1:8080'
      - name: Enforce Coverage
        run: node scripts/check-coverage.mjs 80
```
- **Branch Gates:** Block merge if coverage <80%, Cypress fails, or `escape-limbo` spec fails.
- **Artifacts:** Upload Cypress videos/screenshots + coverage report HTML.

---

## Risk / Blindspot Map
| Risk | Layer | Mitigation |
|------|-------|------------|
| Supabase schema drift | Integration/E2E | Run `schema.sql` before CI; add smoke query step |
| Clerk throttling | E2E | Use session cookie + backoff; add mock fallback tests |
| IndexedDB API variance (Safari) | Unit/Integration | Polyfill `idb` in Jest; run mobile Cypress |
| PWA install prompts | Manual | Quarterly manual test; track issue if fails |

---

## Maintenance Checklist
1. Update fixtures + seeds whenever schema changes (see `docs/schema-guide.md`).
2. Keep `test:ci` script aligned with coverage thresholds.
3. Archive Cypress runs weekly (retain last 7 days).
4. Update this doc when adding/removing specs.

---

## Outcome Target
- 95% of regressions caught pre-prod.
- No "session expired" or infinite loading incidents escape to prod.
- MVP remains deployable within 10 minutes of a green pipeline.
