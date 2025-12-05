# Unified Dev & Deploy: Single Command Strategy

## Objective
Run both frontend (Vite) and backend (Express/Supabase/Clerk) with a single command for local development and production deployment, ensuring seamless, robust, and maintainable operation.

---

## Implementation

### 1. **Local Development**
- Use the script:
  ```sh
  npm run dev:both
  ```
- This runs both frontend and backend concurrently:
  - Frontend: Vite dev server on port 8080
  - Backend: Express API on port 5000
- Vite proxy forwards `/api` to backend.
- Both use the same unified `.env` (copied to backend/ for backend process).

### 2. **Production/Deployment**
- Use a process manager (e.g., `pm2`, `docker-compose`, or a PaaS with multi-process support) to run both servers together.
- Ensure the same unified `.env` is available to both processes.
- Optionally, use a reverse proxy (e.g., Nginx) to route `/api` to backend and all other requests to frontend static build.

---

## Minimal Pivot (if needed)
- If a single process is required (e.g., for certain PaaS), use a Node.js script or Docker Compose to launch both servers.
- Example: `docker-compose.yml` with two services (frontend, backend) sharing the same env file.

---

## Acceptance Criteria
- `npm run dev:both` starts both servers, app is fully functional at `localhost:8080`.
- `/api/health` and all core flows work end-to-end.
- No manual terminal juggling required.
- Unified `.env` is always in sync for both servers.

---

## Rollback
- If any issue arises, revert to running backend and frontend in separate terminals as a fallback.

---

## Ownership
- DevOps/Engineering: Maintain scripts and infra for unified dev/deploy.
- All developers: Use `npm run dev:both` for local dev.

---

## SLOs
- <30s from `npm run dev:both` to fully running MVP.
- 100% parity between local and production environment variables.
- Zero manual intervention for starting both servers.
