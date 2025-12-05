# IndexedDB Health & Recovery Runbook

The Renewra app probes IndexedDB on load and falls back to a Supabase-first mode when local storage is unavailable. Use this guide to observe, reproduce, and recover from IndexedDB failures without blocking onboarding.

## 1. Observe the Health Probe
1. Launch the frontend (`npm run dev`) and open http://localhost:5173 in Chrome.
2. Open DevTools → **Application → Storage → IndexedDB**.
3. Locate the `RenewraCache` database. It should contain stores for `appState`, `profile`, and `routines`.
4. Watch the console for `IndexedDB healthy` or `IndexedDB degraded` logs emitted by `AppContext`. These logs mirror the toast/banner behavior.

## 2. Trigger the Fallback Banner
1. In DevTools → **Application → Storage → Clear storage**, uncheck everything except **IndexedDB**.
2. Click **Clear site data** while the app is running. This simulates a corruption event.
3. Reload the page. The passive banner at the top of the app should read "Local cache offline — continuing in Supabase-first mode" (wording may vary slightly).
4. Confirm that navigation still works and that API calls continue using Supabase even though IndexedDB failed.

## 3. Recover / Rebuild the Cache
1. Click the "Reset local cache" button exposed inside the banner or via `EscapeActions → Clear local cache`.
2. The action calls `AppContext.clearCacheAndRefresh()`, which drops IndexedDB, clears sessionStorage, and reloads the app.
3. After the reload, verify that the `RenewraCache` database is recreated and that the banner disappears.

## 4. Manual Validation Commands
- Run the backend health check (ensures fallbacks still talk to a live API):
  ```cmd
  curl http://localhost:8080/api/health
  ```
- Trigger the IndexedDB check manually from DevTools console:
  ```js
  window.__renewra?.appContext?.diagnoseIndexedDb();
  ```
  The promise resolves with `{ healthy: true }` or `{ healthy: false, error: ... }`.

## 5. Troubleshooting
- **Banner never appears:** ensure you actually cleared IndexedDB, not just localStorage. The fallback triggers only when `window.indexedDB.open` throws or version upgrades fail.
- **App stuck on loading:** check that the backend health endpoint is reachable; IndexedDB failures alone should never block rendering.
- **Repeated corruption:** capture the console stack traces and file an issue referencing the IndexedDB store name so the team can reproduce it with the same data shape.
