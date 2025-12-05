# Phase 2 Validation Plan (Polish & Stability)

**Objective:** Elevate the Renewra workflow (Landing → Onboarding → Home) from hardened (Phase 1) to *delightful and stable*, directly aligning with the MVP goals in `project-overview.md` and the polish tasks in `docs/gaps/phase2.md`.

## 0. Pre-Flight Checklist
- [ ] `npm run validate:phase1` passes (tracking + critical unit tests)
- [ ] Supabase seeded (routines, rewards, streak fixtures)
- [ ] Clerk test session cookie available (`CLERK_TEST_SESSION_COOKIE`)
- [ ] Backend + frontend running locally (`npm run dev:both`)

---

## 1. Validation Matrix
| Layer | Focus | Tests | SLO |
|-------|-------|-------|-----|
| **Unit (40%)** | Skeleton components, optimistic helpers, streak math utilities | Jest + RTL (`npm test -- <pattern>`) | <30s, ≥90% pass |
| **Integration (30%)** | AppContext optimistic flow, profile sync persistence, toast instrumentation, `/api/user/stats` streak calc | Jest + msw (`npm run test -- tests/*.integration.test.ts`) | <60s, 100% API regression catch |
| **E2E (30%)** | Landing → Onboarding → Home with Phase 2 polish (skeletons, toasts, streak card) | Cypress (`npx cypress run --spec e2e/phase2-validation.cy.ts`) | <120s, 100% pass |

*(Matrix mapped directly from `docs/testing-strategy.md`.)*

---

## 2. Deliverable-Specific Checks

### 2.1 Loading Skeletons (`Home`, `Progress`, `Rewards`)
- **Unit:** `src/components/ui/SkeletonCard.test.tsx` ensures shimmer renders and respects size props.
- **Integration:** `tests/loading-states.integration.test.tsx` mocks slow fetch → asserts skeleton visible for ≥300ms, replaced by data afterwards.
- **E2E:** `phase2-validation.cy.ts` throttles network to `500ms` and asserts skeleton placeholders appear before real data.
- **SLO:** Perceived load under 1.5s; zero blank screens.

### 2.2 Optimistic Routine/Reward Updates
- **Unit:** `AppContext.optimistic.test.tsx` ensures local state updates immediately and rolls back on rejected promise.
- **Integration:** `tests/routine-optimistic.integration.test.ts` uses `msw` to delay `/api/routine/complete` and verifies `toast.loading → toast.success/error` sequence.
- **E2E:** `phase2-validation.cy.ts` completes a routine while throttled network; UI should update before backend response; failure scenario reverts state.
- **SLO:** 100% of routine/reward interactions show feedback <200ms.

### 2.3 Profile Preferences Sync (level, streak, XP)
- **Integration:** `tests/profile-sync.integration.test.ts` hits `/api/user/sync` twice to ensure fields persist in Supabase JSONB; verifies cache clear retains stats.
- **E2E:** Clear storage → reload → dashboard still shows latest level/streak.
- **Acceptance:** Clearing browser data must not reset XP/streak; Supabase row contains `{ "level": >0, "currentStreak": >=0, "totalXP": >=0 }`.

### 2.4 Toast Notifications Coverage
- **Unit:** `toast-spy.test.ts` ensures every async helper triggers loading + success/error (mock `toast` object).
- **Integration:** Force `/api/rewards` 500s → verify toast shows actionable copy referencing escape options.
- **E2E:** `escape-limbo.cy.ts` updated to assert toasts fire before CentralErrorBoundary when recoverable.
- **SLO:** 0 silent failures; time to first toast <150ms.

### 2.5 Streak Calculation Endpoint + UI
- **Unit:** `src/lib/streak.test.ts` covering edge-day calculations (DST, gaps).
- **Integration:** `tests/stats-endpoint.integration.test.ts` seeds two completions, expects `/api/user/stats` to return `streak=2`.
- **E2E:** `phase2-validation.cy.ts` completes routines on consecutive simulated days (use Clock API) and verifies "🔥 N-day streak" banner.
- **Acceptance:** Streak resets after >24h gap; Progress page always reflects backend value.

### 2.6 Error Boundary Regression (Phase 1 compat)
- **Integration:** Re-run `tests/error-boundary.integration.test.ts` ensuring new toasts don’t bypass CentralErrorBoundary.
- **E2E:** `escape-limbo.cy.ts` hash route still surfaces Retry/Re-onboard/Logout, even with new trackers.

---

## 3. Phase 2 Validation Script (Manual Sequence)
1. `npm run validate:phase1` – baseline sanity.
2. `npm test -- src/components/ui/SkeletonCard.test.tsx src/contexts/AppContext.optimistic.test.tsx src/lib/streak.test.ts`.
3. `npm test -- tests/profile-sync.integration.test.ts tests/stats-endpoint.integration.test.ts`.
4. `npx cypress run --spec e2e/phase2-validation.cy.ts,e2e/escape-limbo.cy.ts` (requires `CLERK_TEST_SESSION_COOKIE`).
5. Document run in `docs/tests-tracking.md` (include durations, pass/fail, coverage %, toast copy).

---

## 4. Phase 2 SLOs & Acceptance Criteria
| Area | Metric | Acceptance |
|------|--------|------------|
| Skeleton UX | Time-to-first-paint placeholder | <400ms (simulated 3G) |
| Optimistic Actions | Feedback latency | <200ms, rollback on failure |
| Data Persistence | Post-clear sync | 100% stats restored within 1 refresh |
| Toast Coverage | Async flows instrumented | 100% API calls emit loading + resolve toast |
| Streak Accuracy | Calculated server-side | ±0 days vs. DB completions |
| Error Handling | Escape paths | Retry/Re-onboard/Logout visible for every fatal error |

---

## 5. Alignment Notes
- **Product Fit:** Skeletons + optimistic UI keep the seasonal reset journey energetic, echoing the motivational tone from `project-overview.md`.
- **Workflow Integrity:** Every validation step still exercises the Phase 1 atomic flow (Landing → Onboarding → Home) to guarantee no dead transitions.
- **Telemetry:** Continue forwarding `track()` events to `/api/analytics` for all new polish behaviors (skeleton viewed, optimistic rollback, streak highlight).

---

## 6. Go/No-Go Criteria
- ✅ All unit/integration/E2E suites in this doc pass within stated SLOs
- ✅ `/api/analytics/events` shows new events post-run (ensures tracking wired)
- ✅ `docs/tests-tracking.md` updated with Phase 2 validation log
- ✅ No regressions found in Phase 1 acceptance criteria (rerun `phase1-validation.md` smoke list)

If any criterion fails, open a P0 issue, revert the offending change, and rerun this plan end-to-end.
