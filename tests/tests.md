# Integration & Smoke Test Plan for Frontend-Backend Linkage

## Purpose
Ensure robust, reliable, and uniform linkage between frontend and backend. All tests are directly relevant to MVP user workflow and system health.

## Test Types
- **Integration Tests**: Validate API endpoints from frontend, check data flow, and ensure correct responses.
- **Smoke Tests**: Quick checks for critical path (auth, routine completion, leaderboard, rewards, etc.).
- **Status Checks**: Health endpoints, environment uniformity, and config validation.

## Test List
1. **API Health Check**: `/api/health` returns 200 and `{status: 'ok'}`
2. **Frontend-Backend Connection**: Frontend fetches `/api/health` and displays status.
3. **Auth Integration**: Register/login via frontend, receive JWT, and access protected endpoint.
4. **Routine Completion**: Complete a routine from frontend, backend updates XP/streak, emits Socket.io event, and frontend receives update.
5. **Leaderboard Fetch**: Frontend requests `/api/leaderboard`, backend returns anonymized, paginated stats.
6. **Theme/Seasonal Data**: Frontend requests `/api/theme/:userId`, backend/Redis returns correct seasonal JSON.
7. **Rewards List & Redeem**: Frontend fetches `/api/rewards/:userId`, redeems via `/api/redeem`, backend updates and confirms.
8. **Quiz Analysis**: Frontend submits quiz JSON, backend (AI) returns insights, user model updates.
9. **.env & Config Uniformity**: Single `.env` and `package.json` at root, used by both frontend and backend (no duplication).
10. **Smoke Test: All endpoints**: Minimal request to each endpoint from frontend, expect 2xx/4xx and correct JSON structure.

## Metrics of Success
- All endpoints reachable from frontend, correct data returned.
- JWT auth works end-to-end.
- Real-time events (Socket.io) received by frontend.
- No config/env mismatch between frontend and backend.
- All tests automated (Jest + supertest for backend, Cypress/Playwright for frontend).
- 100% pass rate for smoke tests, >90% for integration tests.

## Sufficiency
- If all above pass, linkage is robust and sufficient for MVP.
- Any failure is a blocker for release.
