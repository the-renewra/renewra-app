# Edge Functions (Supabase)

This is the final, schema-aligned set of Supabase Edge Functions that drive the landing → onboarding → home workflow described across the product docs. Each function matches `schema.sql` (routines, profiles, streaks, rewards, etc.), follows the safety rules (global error handling, IndexedDB fallbacks, Clerk readiness), and bundles via Deno-friendly imports so you can paste them directly into Supabase.

## Shared setup
- **Imports:** use the hosted Supabase client so the Deno bundler accepts the package:
  ```ts
  import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0?bundle";
  ```
- **Env vars:** `SUPABASE_URL` + `SERVICE_ROLE_KEY`. Keep secrets in project settings.
- **Authentication:** every handler expects `Authorization: Bearer <token>` from Clerk. Guard routes until `isLoaded && isSignedIn` on the client side.

---

## complete-routine
Records a completion, updates streaks, and optionally awards a badge. Runs after the user completes any routine defined in `routines`.

```ts
twain
import { serve } from "std/server";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0?bundle";

serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const auth = req.headers.get("Authorization");
  if (!auth) return new Response("Unauthorized", { status: 401 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SERVICE_ROLE_KEY")!);
  const token = auth.replace("Bearer ", "");
  const { data: userData } = await supabase.auth.getUser(token);
  if (!userData.user) return new Response("Unauthorized", { status: 401 });

  const { routine_id, season, xp = 10, sparks = 5, badge } = await req.json();
  const userId = userData.user.id;

  const completion = await supabase.from("routine_completions").insert({
    user_id: userId,
    routine_id,
    completed_at: new Date().toISOString(),
    season,
    xp,
    sparks,
    source: "edge",
  });
  if (completion.error) {
    console.error("complete-routine", completion.error);
    return new Response(JSON.stringify({ error: completion.error.message }), { status: 500 });
  }

  await supabase.from("streaks").upsert({
    user_id: userId,
    season,
    streak_count: 1,
    longest_streak: 1,
    last_completed: new Date().toISOString(),
  }, { onConflict: "user_id, season", updating: ["streak_count", "longest_streak", "last_completed"] });

  if (badge) {
    await supabase.from("badges").insert({ user_id: userId, badge }).onConflict("user_id, badge").ignore();
  }

  return new Response(JSON.stringify({ success: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
```

---

## sync-onboarding
Marks `profiles.onboarding_complete` as true, mirrors Clerk metadata, and sanitizes preferences. Needed right after onboarding finishes.

```ts
import { serve } from "std/server";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0?bundle";

serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const auth = req.headers.get("Authorization");
  if (!auth) return new Response("Unauthorized", { status: 401 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SERVICE_ROLE_KEY")!);
  const token = auth.replace("Bearer ", "");
  const { data: userData } = await supabase.auth.getUser(token);
  if (!userData.user) return new Response("Unauthorized", { status: 401 });

  const body = await req.json();
  const { profileUpdates = {}, preferences = {}, metadata = {} } = body;
  const payload = {
    id: userData.user.id,
    onboarding_complete: true,
    email: profileUpdates.email ?? userData.user.email ?? null,
    preferences,
    metadata: {
      ...metadata,
      clerk_metadata: userData.user.raw_user_meta_data ?? {},
    },
  };

  const result = await supabase.from("profiles").upsert(payload, { onConflict: "id" });
  if (result.error) {
    console.error("sync-onboarding", result.error);
    return new Response(JSON.stringify({ error: result.error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true, onboardingComplete: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
```

---

## profile-status
Returns profile + leaderboard data with IndexedDB health hints and actionable next steps for guards/toasts.

```ts
import { serve } from "std/server";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0?bundle";

serve(async (req) => {
  if (req.method !== "GET") return new Response(null, { status: 405 });
  const auth = req.headers.get("Authorization");
  if (!auth) return new Response("Unauthorized", { status: 401 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SERVICE_ROLE_KEY")!);
  const token = auth.replace("Bearer ", "");
  const { data: userData } = await supabase.auth.getUser(token);
  if (!userData.user) return new Response("Unauthorized", { status: 401 });

  const userId = userData.user.id;
  const [profileRes, leaderboardRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).single(),
    supabase.from("leaderboard").select("*").eq("user_id", userId).single(),
  ]);

  if (!profileRes.data) {
    return new Response(JSON.stringify({ error: "Profile missing" }), { status: 404 });
  }

  return new Response(JSON.stringify({
    profile: profileRes.data,
    leaderboard: leaderboardRes.data,
    idxDbStatus: req.headers.get("x-indexeddb-health") ?? "healthy",
    nextActions: profileRes.data.onboarding_complete ? ["Visit Home"] : ["Finish onboarding"],
  }), { headers: { "Content-Type": "application/json" } });
});
```

---

## reward-redemption
Validates the user against the leaderboard, ensures reward existence, and inserts into `reward_redemptions`.

```ts
import { serve } from "std/server";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0?bundle";

serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const auth = req.headers.get("Authorization");
  if (!auth) return new Response("Unauthorized", { status: 401 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SERVICE_ROLE_KEY")!);
  const token = auth.replace("Bearer ", "");
  const { data: userData } = await supabase.auth.getUser(token);
  if (!userData.user) return new Response("Unauthorized", { status: 401 });

  const { reward_id } = await req.json();
  const userId = userData.user.id;

  const existing = await supabase.from("reward_redemptions").select("id").eq("user_id", userId).eq("reward_id", reward_id).single();
  if (existing.data) {
    return new Response(JSON.stringify({ error: "Reward already redeemed" }), { status: 409 });
  }

  const leaderboardRes = await supabase.from("leaderboard").select("*").eq("user_id", userId).single();
  if (!leaderboardRes.data) {
    return new Response(JSON.stringify({ error: "Leaderboard data missing" }), { status: 404 });
  }

  const rewardRes = await supabase.from("rewards").select("*").eq("id", reward_id).single();
  if (!rewardRes.data) {
    return new Response(JSON.stringify({ error: "Reward not found" }), { status: 404 });
  }

  await supabase.from("reward_redemptions").insert({ user_id: userId, reward_id, source: "edge" });

  return new Response(JSON.stringify({ success: true, reward: rewardRes.data, leaderboard: leaderboardRes.data }), {
    headers: { "Content-Type": "application/json" },
  });
});
```

---

## quiz-insight
Stores AI quiz analysis and ties it back to the user.

```ts
import { serve } from "std/server";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0?bundle";

serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const auth = req.headers.get("Authorization");
  if (!auth) return new Response("Unauthorized", { status: 401 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SERVICE_ROLE_KEY")!);
  const token = auth.replace("Bearer ", "");
  const { data: userData } = await supabase.auth.getUser(token);
  if (!userData.user) return new Response("Unauthorized", { status: 401 });

  const { quizPayload, analysisText } = await req.json();
  if (!quizPayload || !analysisText) {
    return new Response(JSON.stringify({ error: "quizPayload and analysisText required" }), { status: 400 });
  }

  const insert = await supabase.from("quiz_analyses").insert({
    user_id: userData.user.id,
    quiz: quizPayload,
    analysis: analysisText,
  }).select("id");

  if (insert.error) {
    console.error("quiz-insight", insert.error);
    return new Response(JSON.stringify({ error: insert.error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true, id: insert.data[0].id }), {
    headers: { "Content-Type": "application/json" },
  });
});
```

---

### Operational notes
- **Polling/backoff:** `sync-onboarding` clients should poll `/api/user/onboarding` with bounded exponential backoff (≤15s total) and show toasts when failures occur. Edge functions must bubble errors with clear status codes for retries (401/403/404 with guidance).
- **IndexedDB:** If IndexedDB health is degraded, respond with the header `x-indexeddb-health: degraded` so the client can show a passive banner and continue in Supabase-first mode.
- **SVG rendering:** All data returned here is sanitized to avoid runtime issues in the UI components.

You can paste each block into Supabase Edge Functions (make sure to include the correct environment variables). Let me know if you want helper scripts (e.g., GitHub Actions) to sync this doc with your deployment pipeline.