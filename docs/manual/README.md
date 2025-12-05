# Manual Operations Directory

This folder centralizes every manual step required to keep the Renewra reset workflow healthy while automation is still in progress. Each guide is intentionally prescriptive so new operators can execute the landing → onboarding → Clerk auth → Home loop without tribal knowledge.

## Quick Navigation
- [`supabase.md`](./supabase.md) — Apply schema updates, seed data, and validate Supabase-side onboarding persistence.
- [`clerk.md`](./clerk.md) — Create the recovery harness user, capture long-lived sessions, and mirror onboarding metadata.
- [`indexeddb.md`](./indexeddb.md) — Observe the IndexedDB health probe, trigger the fallback banner, and recover when local storage corrupts.

> Always cross-check notes in `manual.md` for environment variables, then follow the specific runbooks here when touching Supabase, Clerk, or IndexedDB.
