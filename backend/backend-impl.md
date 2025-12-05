# Backend Implementation Strategy for Reset PWA

## Objective
Establish a robust, maintainable, and production-ready backend in `/backend` that mirrors the architecture and requirements defined in `.specstory` and supports the MVP and future scaling, without disrupting current working code in `/src` and root.

## Guiding Principles
- **Non-Disruptive:** Do not break or move existing working MVP code until `/backend` is fully functional and tested.
- **Incremental Migration:** Build out `/backend` in parallel, porting and improving code as needed.
- **Spec-Driven:** Follow the architecture and requirements in `.specstory/history/2025-11-27_23-23Z-backend-architecture-for-reset-pwa-development.md`.
- **Test at Each Step:** Validate endpoints and integrations as each component is added.

## Implementation Steps & Priorities
1. **Scaffold `/backend` Structure**
   - `/controllers`, `/models`, `/routes`, `/middlewares`, `/services`, `/utils`, `/tests`
   - Root files: `server.js`, `package.json`, `.env.example`, `.gitignore`, `docker-compose.yml`, `Procfile`
2. **Core Express Server**
   - Minimal `server.js` with health check, CORS, helmet, logging, and error handling
   - Connect to MongoDB and Redis
   - Socket.io setup
3. **User/Auth Models & Controllers**
   - Mongoose User model with profile, progress, seasonal unlocks
   - Auth controller for register/login (JWT, bcrypt, OAuth ready)
4. **Routine & Reward Models/Controllers**
   - Mongoose Routine and Reward models
   - Controllers for completion, recommendation, reward redemption
5. **API Routes**
   - `/api/auth`, `/api/routines`, `/api/rewards`, `/api/leaderboard`, `/api/theme`, `/api/analyzeQuiz`, `/api/shareBadge`
6. **Middleware**
   - JWT auth, error handler, validation (Joi)
   - Rate limiting
7. **Services**
   - OpenAI integration, Firebase Admin, ML personalization (TensorFlow.js placeholder)
8. **Utilities**
   - Seasonal detector, helpers
9. **Testing**
   - Jest unit and integration tests for all endpoints
10. **Documentation & Migration**
    - Update docs, ensure `/backend` is production-ready
    - Plan cutover from root `/src` to `/backend` for main server process

## Migration & Cutover Plan
- Develop and test `/backend` in isolation
- Once `/backend` passes all tests and matches/exceeds current MVP functionality, switch main process to use `/backend/server.js`
- Remove/clean up legacy code in `/src` and root as needed

## Immediate Next Step
- Scaffold `/backend` with required folders and minimal `server.js` (health check only)
- Validate server runs and responds on `/api/health`

---
_Last updated: 2025-11-29_
