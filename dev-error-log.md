# [2025-12-01T22:58:23Z] Proxy Connection Refused
- **Symptom:** Frontend (Vite) could not reach backend `/api/health` endpoint. Error: ECONNREFUSED.
- **Root Cause:** Vite proxy was not forwarding `/api` requests to backend on port 5000, or backend was not running/accessible.
- **Solution:** Verified `vite.config.ts` contains:
  ```ts
  server: {
    port: 8080,
    proxy: {
      '/api': 'http://127.0.0.1:5000',  // Changed from localhost to 127.0.0.1
    },
  }
  ```
  Ensured backend is running on port 5000. Restarted both frontend and backend. Confirmed `/api/health` is reachable from frontend.

---

# [2025-12-01T23:51:54Z] Session Expired / Profile Missing
- **Symptom:** User sees "Session expired or failed to load user" after signing in via Clerk. SVG error: `<path> attribute d: Expected moveto path command ('M' or 'm'), "undefined"`.
- **Root Cause (Primary):** Race condition where frontend calls `/api/user/profile` before a Supabase profile row exists for the newly authenticated Clerk user. Backend correctly returns 404, but frontend interprets this as a session failure.
- **Root Cause (Secondary):** PhoenixMascot component crashes when rendered with invalid/null user data during error state, producing misleading SVG errors.
- **Solution:**
  1. Created `/api/user/sync` endpoint that idempotently creates a default profile if one doesn't exist.
  2. Modified `AppContext.refreshData()` to call `/api/user/sync` BEFORE `/api/user/profile` to guarantee a profile exists.
  3. Added defensive rendering to `PhoenixMascot.tsx` to return null if level is invalid.
- **Files Modified:**
  - `backend/routes/user.js`: Added `/api/user/sync` POST endpoint
  - `src/contexts/AppContext.tsx`: Added sync call before profile fetch
  - `src/components/PhoenixMascot.tsx`: Added null check for invalid level
- **Verification:** Restart backend and frontend, sign in with a new Clerk account, verify smooth transition to /home without errors.### 2025-11-30 (3)

**Error:**
PhoenixMascot SVG error: `<path> attribute d: Expected moveto path command ('M' or 'm'), "undefined".`

**Solution:**
Defensively coerce the `level` prop in PhoenixMascot to always be a valid number (default 1 if undefined, null, NaN, or not finite).
### 2025-11-30 (2)

**Error:**
Syntax Error in `Profile.tsx`: Stray `icon: Palette, ...` and related lines after the error boundary return block, not inside any array or function.

**Solution:**
Removed the stray lines. Ensured `menuItems` array is only defined once, in the correct place inside the component.
## Dev Error Log

### 2025-11-30

**Error:**
Syntax Error in `Profile.tsx`: `if (error) { ... }` block was placed inside the `if (isLoading) { ... }` block, causing a parse error (`Expected ',', got 'if'`).

**Solution:**
Moved the `if (error)` block outside and after the `if (isLoading)` block so both are top-level return guards.

# [2025-12-03T16:58:52.637Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-03T17:03:42.135Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-03T17:06:46.747Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-03T17:07:09.919Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-03T17:07:51.312Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-03T17:08:16.750Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-03T17:28:55.501Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-03T17:37:15.291Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-03T17:39:44.549Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-03T17:41:46.890Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-03T17:42:06.712Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T01:33:46.730Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T01:43:30.035Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T14:31:33.370Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T14:41:18.943Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T14:43:20.716Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T14:48:19.704Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T14:49:03.139Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T14:54:06.113Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T15:09:10.536Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T15:23:04.249Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T15:57:31.447Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T16:01:28.594Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T16:02:38.290Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T16:03:49.503Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T16:42:33.130Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T16:47:13.753Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T16:47:58.719Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:00:02.483Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:01:32.917Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T17:09:02.820Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:09:24.032Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T17:12:57.176Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:14:04.592Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T17:35:39.266Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:41:47.871Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T17:42:21.802Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:42:43.587Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T17:45:33.869Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:47:23.760Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T17:48:30.864Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T17:50:33.497Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T17:56:53.978Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T18:01:39.435Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T18:10:25.305Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T18:11:02.760Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T18:12:03.128Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T18:19:04.271Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T18:27:05.054Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T20:38:11.778Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T20:44:44.176Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T20:46:16.514Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T20:52:25.669Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T21:17:43.418Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T21:20:59.380Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T21:22:52.381Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T21:25:02.136Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T21:25:07.623Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T21:26:33.057Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T21:27:01.227Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T21:29:06.773Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T21:41:16.951Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-04T21:43:17.935Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T21:47:09.996Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T22:53:25.034Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-04T22:57:46.613Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:08:05.629Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:10:55.185Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T02:15:07.726Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:15:09.107Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:16:10.826Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:16:10.839Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:16:13.818Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:19:40.554Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:19:40.560Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:19:41.538Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:19:42.081Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:19:43.919Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:19:44.874Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:20:11.375Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:20:11.375Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:20:18.899Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T02:21:39.120Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:22:34.297Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T02:22:45.134Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T02:22:46.071Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T02:25:46.886Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T02:38:06.110Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:03:06.173Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:03:42.283Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T03:03:42.288Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:04:28.240Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:10:05.462Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:11:40.860Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:13:02.425Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:14:23.157Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:20:34.404Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:26:04.250Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:27:20.933Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:27:29.600Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:29:40.688Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:32:05.845Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:32:32.624Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:34:06.571Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:34:14.115Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T03:35:53.413Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:36:49.793Z] Backend Event
[SHUTDOWN] Received SIGINT. Closing server.


# [2025-12-05T03:38:42.313Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T03:47:20.955Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T04:03:40.532Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T04:03:46.445Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T04:55:24.763Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T04:55:37.864Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T04:55:42.996Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T04:55:55.308Z] Backend Event
[BOOT] Backend running on port 5000


# [2025-12-05T04:55:55.315Z] Backend Event
Port 5000 already in use. Stop other backend instances.


# [2025-12-05T04:55:59.649Z] Backend Event
Port 5000 already in use. Stop other backend instances.
