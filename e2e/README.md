// e2e/README.md
# E2E Test Suite

This directory contains Cypress E2E tests for all error, escape, and limbo flows, as well as onboarding/auth workflow enforcement.

## Running E2E Tests

1. Install Cypress (if not already):
   npm install --save-dev cypress

2. Run Cypress test runner:
   npx cypress open

3. All tests in `e2e/` will be discovered automatically.

## Coverage
- Backend/API health check and retry
- Centralized error/escape UI (Retry, Logout)
- Session expiry and limbo escape
- Onboarding/auth workflow enforcement
- Protected route access control

> All flows are covered to ensure no user is ever left in limbo and all errors are actionable.
