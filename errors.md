# errors.md

## 2025-12-04 – Backend health crash blocks MVP
- **Symptom:** `/api/health` responded with 500 whenever Supabase credentials or data were missing, causing the frontend to stall on the Progress/Profile shells.
- **Root Cause:** The health endpoint attempted a `routines` count before verifying configuration, then bubbled Supabase errors/503 statuses. The frontend strictly required `status === "ok"`, so any degraded response prevented the app from advancing beyond the loading gate.
- **Remediation:**
  1. `/api/health` now always returns HTTP 200 with `status: "ok"` plus a `mode` + `checks` payload so we can run diagnostics without taking the UI offline.
  2. `checkBackendHealth` accepts degraded modes (still surfaces messages) but keeps `needs-seed` as a hard failure so onboarding cannot proceed blindly.
- **Verification:** `npm test -- smoke.integration.test.js` (or `npm run validate:phase1`) confirms the server returns `{ status: "ok" }` even when Supabase is unavailable.
