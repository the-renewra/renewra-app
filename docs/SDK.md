# Reset PWA SDK & Integration Notes

## Frontend SDKs
- **React v18**: UI, state, hooks
- **Tailwind v3**: Styling
- **Framer Motion v11**: Animations
- **Workbox v7**: Service worker for offline/seasonal caching
- **Haptics**: [50,30,50] vibration patterns for feedback

### Integration Nuances
- Use `fetch` with `Authorization: Bearer <token>` for all protected endpoints
- Handle 401 errors by redirecting to login
- Service worker caches seasonal assets for offline use
- Haptic feedback for streaks, badge unlocks

## Backend SDKs
- **Express/Mongoose/Redis**: REST API, schema, caching
- **OpenAI GPT-4o**: Quiz analysis, routine generation (rate-limited)
- **TensorFlow.js v4**: ML recommendations (Node port)
- **Redis**: TTL for theme/recommendation caches (1 day)
- **MongoDB**: Sharding for leaderboard scale
- **Firebase Admin SDK v12**: Push notifications

### Backend Nuances
- Redis caches theme/recommendation JSON (TTL 1 day)
- OpenAI API throttled to 10 req/min/user
- MongoDB aggregation for anonymized leaderboard
- All endpoints return standardized JSON: `{ status, ... }`

## Integration Notes
- All API endpoints require JWT except register/login
- Use `POST /api/auth/register` and `/api/auth/login` to obtain JWT
- For real-time updates, connect to Socket.io at `/`
- For AI/ML, handle fallback if OpenAI/TensorFlow unavailable

---
See `product.md` for product/strategy details.
