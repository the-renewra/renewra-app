# Core Features (MVP)

- **Dashboard**: View your stats, streaks, and quick links (see `src/features/dashboard/Dashboard.tsx`)
- **Profile**: Manage your user info and settings (see `src/features/profile/Profile.tsx`)
- **Routines**: Track and complete routines (see `src/features/routines/Routines.tsx`)
- **Rewards**: Unlock and redeem rewards (see `src/features/rewards/Rewards.tsx`)

All features are modular and can be found in the `src/features/` directory. Pages route to these modules for seamless navigation.



# Reset PWA Backend (MVP)

Robust, scalable backend for the Reset progressive web app (PWA).

## Tech Stack
- Node.js v20, Express.js v4.18
- Clerk (authentication)
- Supabase (data only)
- Redis v7 (caching)
- Socket.io v4 (real-time)
- OpenAI GPT-4o, TensorFlow.js v4 (AI/ML)
- Winston v3 (logging), Helmet v7, CORS v2.8
- Docker, PM2, node-cron, Firebase Admin SDK

## Setup
1. Clone the repo
2. Copy `.env.example` to `.env` and fill in secrets (see Clerk and Supabase keys)
	- Include `CLERK_TEST_SESSION_COOKIE` when you plan to run Cypress e2e specs (Clerk Dashboard → Sessions → Create test session → copy cookie value).
	- Set `VITE_STREAM_ANALYTICS_DEV=true` if you want browser `track()` events mirrored into the backend terminal while developing.
	- The app will show a clear error if `VITE_CLERK_PUBLISHABLE_KEY` is missing at runtime.
3. Run `npm install`
4. Start Redis (or use `docker-compose up`)
5. Start the frontend: `npm run dev` (for Vite dev server)
6. Start the backend: `npm start` (for Node/Express server)
7. Run tests: `npm test`
8. Lint code: `npm run lint`
9. Build for production: `npm run build`
10. Run full QA: `npm run qa`
3. Run `npm install`
4. Start Redis (or use `docker-compose up`)
5. Start server: `npm start`
6. Run tests: `npm test`

## API Endpoints
- `GET /api/profile` — Get current user profile (Clerk-protected)
- `POST /api/routines/completeRoutine` — Complete routine (XP, streak, badges, emits real-time update)
- `GET /api/leaderboard?season=...` — Leaderboard (anonymized, paginated)
- `GET /api/theme/:userId?date=...` — Get seasonal theme (Redis cached)
- `GET /api/routines/recommend/:userId?season=...` — Routine recommendations (ML, TensorFlow.js)
- `POST /api/routines/analyzeQuiz` — Analyze quiz (OpenAI GPT-4o)
- `POST /api/routines/shareBadge` — Generate shareable badge URL
- `GET /api/rewards/:userId` — List available unlocks
- `POST /api/rewards/redeem` — Redeem reward (Reset Sparks)

## Environment Variables
See `.env.example` for all required variables (Clerk, Supabase, Redis, etc). Optional: `VITE_STREAM_ANALYTICS_DEV=true` enables live forwarding of tracking events to the backend's `/api/analytics/track` logger so terminal output mirrors runtime issues.

**Runtime Secret Validation:**
If `VITE_CLERK_PUBLISHABLE_KEY` is missing, the app will show a clear error in the browser and halt. Always copy `.env.example` to `.env` and fill in your secrets before running locally or deploying.

## Deployment
- Use `docker-compose up` for local dev
- Use `Procfile` for Heroku/AWS
- HTTPS enforced in production
- PM2 recommended for clustering

## Testing
- Jest v29 for unit/integration tests (`npm test`)
- Cypress v15 for end-to-end tests (`npx cypress run`)

### End-to-End Setup
1. Generate a dedicated Clerk test session from the Clerk Dashboard → Sessions → **Create test session**
2. Copy the `__session` cookie value and set it as `CLERK_TEST_SESSION_COOKIE` in `.env`
3. Start both frontend/backend servers (`npm run dev:both`)
4. Run the atomic workflow spec: `npx cypress run --spec e2e/atomic-workflow.cy.ts`
5. Specs automatically inject the cookie to exercise landing → onboarding → home without manual login

## Docs
- See `docs/SDK.md` for frontend/backend SDKs and integration notes
- See `docs/product.md` for product/strategy overview

## Usage Notes

- All core features (dashboard, profile, routines, rewards) are modular and can be extended easily.
- Navigation is seamless between modules; see `src/pages/` and `src/features/` for entry points.
- Secret management is enforced at runtime for safety.

---
For any issues, open an issue or contact the maintainer.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/5e093996-1254-4353-9a13-a06936227eeb) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
