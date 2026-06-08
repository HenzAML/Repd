# Gainz — Project Context for Claude Code

## What this app is

Gainz is a minimalist fitness tracking web app for a small friend group (2–5 people). The core idea is **gamification + social accountability** — not just logging workouts, but making consistency feel rewarding and making your friends hold you accountable.

It is **not** a feature-heavy fitness platform. Every screen should be fast to use. Logging a workout should take under 30 seconds.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React + TypeScript (Vite) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite` plugin) |
| Routing | React Router v6 |
| Backend / DB | Supabase (Postgres + Auth + Realtime) |
| AI | OpenRouter API (vision + chat) |
| Hosting | Vercel |

---

## Project structure (target)

```
gainz/
├── src/
│   ├── lib/
│   │   ├── supabase.ts          # Supabase client singleton
│   │   └── openrouter.ts        # OpenRouter fetch helpers
│   ├── hooks/
│   │   ├── useProfile.ts        # current user profile + XP
│   │   ├── useWorkoutLogs.ts
│   │   ├── useMealLogs.ts
│   │   ├── useBodyLogs.ts
│   │   ├── useHabitLogs.ts
│   │   ├── useGroup.ts          # group + leaderboard
│   │   └── useChallenges.ts
│   ├── components/
│   │   ├── ui/                  # reusable primitives (Button, Card, Input, Badge)
│   │   ├── layout/              # AppShell, BottomNav, TopBar
│   │   ├── heatmap/             # ActivityHeatmap component
│   │   ├── logging/             # WorkoutForm, MealForm, BodyForm, HabitRow
│   │   ├── leaderboard/         # WeeklyLeaderboard, RankBadge
│   │   └── coach/               # ChatWindow, MealScanUpload
│   ├── pages/
│   │   ├── AuthPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── WorkoutPage.tsx
│   │   ├── MealPage.tsx
│   │   ├── BodyPage.tsx
│   │   ├── GroupPage.tsx
│   │   ├── ChallengePage.tsx
│   │   └── CoachPage.tsx
│   ├── types/
│   │   └── database.ts          # TypeScript types mirroring Supabase schema
│   ├── App.tsx
│   └── main.tsx
├── .env.local                   # secrets (not committed)
├── vite.config.ts
└── index.html
```

---

## Environment variables

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_OPENROUTER_API_KEY=your_openrouter_key
```

All are prefixed `VITE_` so Vite exposes them to the browser. Never use `process.env` — always `import.meta.env.VITE_*`.

---

## Supabase client

`src/lib/supabase.ts`:
```ts
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export const supabase = createClient<Database>(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

Always import from this file — never instantiate a new client elsewhere.

---

## Database schema (full)

All tables live in the `public` schema. RLS is enabled on all tables.

### `profiles`
Extends `auth.users`. Auto-created on signup via trigger.
```sql
id uuid PK (= auth.users.id)
username text unique
avatar_url text
goal text          -- 'bulk' | 'cut' | 'maintain'
calories_target int   default 2200
protein_target int    default 150
split text            -- e.g. 'upper_lower', 'ppl', 'full_body'
weekly_workout_goal int default 4
weight_kg float
xp_total int          default 0
streak_days int       default 0
streak_last_date date
created_at timestamptz
```

### `groups`
```sql
id uuid PK
name text
invite_code text unique  -- 8-char random hex, auto-generated
created_by uuid FK -> profiles.id
created_at timestamptz
```

### `group_members`
```sql
id uuid PK
group_id uuid FK -> groups.id
user_id uuid FK -> profiles.id
joined_at timestamptz
UNIQUE(group_id, user_id)
```

### `workout_logs`
```sql
id uuid PK
user_id uuid FK -> profiles.id
name text              -- e.g. "Upper A", "Push Day"
split_type text        -- 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'full'
exercises jsonb        -- [{name, sets, reps, weight_kg}]
duration_min int
xp_earned int          -- auto-set by trigger (50 XP)
logged_date date       default current_date
created_at timestamptz
```

`exercises` example:
```json
[
  { "name": "Bench Press", "sets": 4, "reps": 8, "weight_kg": 80 },
  { "name": "Incline DB Press", "sets": 3, "reps": 10, "weight_kg": 24 }
]
```

### `meal_logs`
```sql
id uuid PK
user_id uuid FK -> profiles.id
name text              -- e.g. "Khao man gai", "Protein shake"
meal_type text         -- 'breakfast' | 'lunch' | 'dinner' | 'snack'
calories int
protein_g float
carbs_g float
fat_g float
source text            -- 'photo' | 'text' | 'manual'
logged_date date       default current_date
created_at timestamptz
```

### `body_logs`
```sql
id uuid PK
user_id uuid FK -> profiles.id
weight_kg float
body_fat_pct float
measurements jsonb     -- {chest_cm, waist_cm, hips_cm, arm_cm}
logged_date date       default current_date
created_at timestamptz
```

### `habit_logs`
```sql
id uuid PK
user_id uuid FK -> profiles.id
habit text             -- 'water' | 'sleep' | 'steps' | 'supplements' | custom
logged_date date       default current_date
created_at timestamptz
UNIQUE(user_id, habit, logged_date)
```

### `challenges`
```sql
id uuid PK
group_id uuid FK -> groups.id
challenger_id uuid FK -> profiles.id
opponent_id uuid FK -> profiles.id
goal_description text  -- e.g. "4 workouts per week for 4 weeks"
stake_thb int          -- amount in Thai Baht (can be 0)
frequency text         -- 'weekly' | 'total'
target_count int       -- e.g. 4 (workouts per week)
start_date date
end_date date
status text            -- 'active' | 'completed' | 'failed' | 'disputed'
created_at timestamptz
```

### `challenge_weeks`
Tracks weekly progress per participant.
```sql
id uuid PK
challenge_id uuid FK -> challenges.id
user_id uuid FK -> profiles.id
week_number int
actual_count int           default 0
confirmed_by_opponent boolean default false
created_at timestamptz
UNIQUE(challenge_id, user_id, week_number)
```

### `ai_chat_logs`
Stores coach conversation history per user.
```sql
id uuid PK
user_id uuid FK -> profiles.id
role text    -- 'user' | 'assistant'
content text
created_at timestamptz
```

---

## Database triggers & functions

### Auto-create profile on signup
```sql
-- trigger: on_auth_user_created → handle_new_user()
-- inserts a row into profiles with username = email prefix
```

### XP triggers
XP is awarded automatically on insert — **never manually update xp_total from the frontend**:
- `workout_logs` insert → +50 XP
- `meal_logs` insert → +10 XP
- `body_logs` insert → +30 XP
- `habit_logs` insert → +5 XP

### Streak function
Call this RPC after any successful daily log:
```ts
await supabase.rpc('update_streak', { p_user_id: user.id })
```
Logic: if `streak_last_date` = yesterday → increment. If today → no-op. Otherwise → reset to 1.

---

## XP rank system

| Rank | XP threshold |
|---|---|
| Newbie | 0 |
| Regular | 500 |
| Consistent | 1,500 |
| Beast | 4,000 |
| Legend | 10,000 |

Compute rank client-side from `profile.xp_total`. No DB column needed.

```ts
export function getRank(xp: number) {
  if (xp >= 10000) return { label: 'Legend', next: null, nextXp: null }
  if (xp >= 4000)  return { label: 'Beast', next: 'Legend', nextXp: 10000 }
  if (xp >= 1500)  return { label: 'Consistent', next: 'Beast', nextXp: 4000 }
  if (xp >= 500)   return { label: 'Regular', next: 'Consistent', nextXp: 1500 }
  return           { label: 'Newbie', next: 'Regular', nextXp: 500 }
}
```

---

## Leaderboard logic

Weekly leaderboard is computed from XP earned this week (Monday–Sunday), not `xp_total`. Query pattern:

```ts
// Get workout_logs + meal_logs + body_logs + habit_logs
// for all group members, filtered to current week
// sum XP per user: workout=50, meal=10, body=30, habit=5
// sort descending
```

The leaderboard resets each Monday. No separate table needed — always computed live.

---

## Heatmap logic

GitHub-style activity grid. One cell = one day. Shade based on number of distinct log types that day (0–4):
- 0 = empty cell
- 1 = light green
- 2 = medium green
- 3 = dark green
- 4 = darkest green (all four: workout + meal + body + habit)

Show last 16 weeks (112 days). Compute client-side from all log tables.

---

## AI features

### Meal scan (vision)

Endpoint: `POST https://openrouter.ai/api/v1/chat/completions`

```ts
// src/lib/openrouter.ts
export async function scanMeal(imageBase64: string, mimeType: string) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-flash-1.5',
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${imageBase64}` }
          },
          {
            type: 'text',
            text: `Identify this meal and estimate its macros. Respond ONLY with valid JSON, no markdown, no explanation:
{"dish_name": "...", "calories": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0, "confidence": "high|medium|low"}`
          }
        ]
      }],
      max_tokens: 200,
    })
  })
  const data = await res.json()
  return JSON.parse(data.choices[0].message.content)
}
```

Also support text-based meal description — same endpoint, just skip the image and pass the description as text.

### Coach chatbot

The system prompt is **dynamically built at request time** from real user data fetched from Supabase. This is what makes it actually useful.

```ts
export function buildCoachSystemPrompt(context: CoachContext): string {
  return `You are a concise, no-BS fitness coach inside the Gainz app.

User: ${context.username}
Goal: ${context.goal} (bulk / cut / maintain)
Daily targets: ${context.protein_target}g protein, ${context.calories_target} kcal
Current weight: ${context.weight_kg ?? 'not set'} kg
Weekly workout goal: ${context.weekly_workout_goal}x
Active challenge: ${context.challenge ?? 'none'}
Streak: ${context.streak_days} days

Today (${new Date().toLocaleDateString('en-TH')}):
- Meals: ${context.todayMeals.length === 0 ? 'nothing logged yet' : context.todayMeals.map(m => m.name).join(', ')}
- Protein so far: ${context.todayProtein}g / ${context.protein_target}g
- Calories so far: ${context.todayCalories} / ${context.calories_target} kcal
- Workout today: ${context.todayWorkout ?? 'not done yet'}

This week: ${context.weekWorkouts} / ${context.weekly_workout_goal} workouts done

Rules:
- Keep replies short (2–4 sentences max unless a detailed plan is asked for)
- Be direct — no filler phrases
- Use Thai food context naturally (pad kra pao, khao man gai, 7-Eleven, etc.)
- When recommending exercises, match the user's current split: ${context.split}`
}
```

`CoachContext` type:
```ts
type CoachContext = {
  username: string
  goal: string
  protein_target: number
  calories_target: number
  weight_kg: number | null
  weekly_workout_goal: number
  split: string
  streak_days: number
  challenge: string | null
  todayMeals: { name: string }[]
  todayProtein: number
  todayCalories: number
  todayWorkout: string | null
  weekWorkouts: number
}
```

Chat history is stored in `ai_chat_logs` and loaded on page mount. Send last 10 messages as history for context continuity.

Model for coach: `google/gemini-flash-1.5` or `meta-llama/llama-3.1-8b-instruct` (cheaper).

---

## Routing structure

```
/                   → redirect to /dashboard if authed, else /auth
/auth               → AuthPage (Supabase Auth UI)
/dashboard          → DashboardPage (heatmap, streak, XP, quick log)
/workout            → WorkoutPage (log workout, history)
/meal               → MealPage (log meal, daily macro totals, scan)
/body               → BodyPage (log weight/measurements, progress chart)
/group              → GroupPage (leaderboard, members, invite code)
/challenge          → ChallengePage (active challenge, weekly confirm)
/coach              → CoachPage (chatbot + meal scan)
```

---

## Auth flow

Use `@supabase/auth-ui-react` for the auth page — minimal setup, handles email/password + magic link out of the box.

After login, `supabase.auth.onAuthStateChange` drives routing. Protect all routes except `/auth` with a simple `<ProtectedRoute>` wrapper that checks `session`.

On first login (profile has no `weight_kg`), redirect to a simple onboarding flow to collect: goal, weight, protein target, split preference.

---

## Key design principles

- **Minimalist UI** — no clutter. Every screen should have one primary action.
- **Speed** — logging should be fast. Prefer tapping saved presets over typing.
- **Offline-tolerant** — optimistic UI updates, don't wait for Supabase to confirm before showing feedback.
- **Mobile-first** — the app will be used at the gym on a phone. Touch targets minimum 44px. Bottom nav for main navigation.
- **Dark mode** — support it. Use Tailwind's `dark:` variants.

---

## Component conventions

- Use functional components + hooks only — no class components.
- Co-locate types with their component file unless shared across multiple files.
- Custom hooks live in `src/hooks/` and handle all Supabase queries. Pages and components never call `supabase` directly.
- Use `async/await` with try/catch for all Supabase calls — never `.then()` chains.
- Loading states: use a `loading` boolean from hooks, show a skeleton or spinner.
- Error states: surface errors with a small inline message, not an alert/modal.

---

## Tailwind conventions

- Use Tailwind v4 — config is zero-config, just `@import "tailwindcss"` in `index.css`.
- Color palette: lean on `green-*` (primary), `zinc-*` (neutral/dark), `amber-*` (XP/warnings).
- Avoid arbitrary values (`w-[137px]`) — stick to the scale.
- Common card pattern: `bg-zinc-900 border border-zinc-800 rounded-xl p-4`
- Dark mode is the default — design dark-first.

---

## Build order (follow this sequence)

1. **Scaffold** — Vite + React + TS + Tailwind + Router ✅ (partially done in chat)
2. **Supabase client + types** — `src/lib/supabase.ts` + `src/types/database.ts`
3. **Auth** — `AuthPage.tsx` + `ProtectedRoute` + `onAuthStateChange` in `App.tsx`
4. **AppShell + routing** — bottom nav, page shell, all routes stubbed
5. **Dashboard** — heatmap, streak pill, XP card, quick-log buttons
6. **Workout logging** — `WorkoutPage` with exercise form + history list
7. **Meal logging** — `MealPage` with daily macro totals + manual log form
8. **Body logging** — `BodyPage` with weight entry + simple progress display
9. **Habit logging** — simple check-in row on dashboard
10. **Group + leaderboard** — `GroupPage` with invite code, member list, weekly XP board
11. **Challenges** — `ChallengePage` create/view/confirm flow
12. **AI meal scan** — photo upload → OpenRouter vision → prefill meal form
13. **AI coach chatbot** — `CoachPage` with context-injected system prompt

---

## Supabase setup checklist (already done)

- [x] All tables created with correct schema
- [x] RLS enabled on all tables
- [x] RLS policies created (own rows + group member visibility)
- [x] `handle_new_user` trigger wired to `auth.users`
- [x] XP triggers on all 4 log tables
- [x] `update_streak` RPC function created

## Still needed in Supabase dashboard

- [ ] Enable **Email** auth provider (Authentication → Providers)
- [ ] Set Site URL to `http://localhost:5173` for local dev (Authentication → URL Configuration)
- [ ] Add `https://your-app.vercel.app` to redirect URLs before deploying

---

## Deployment (Vercel — do this last)

1. Create GitHub repo and push code
2. Connect repo to Vercel
3. Add environment variables in Vercel dashboard (same as `.env.local`)
4. Update Supabase redirect URLs to include the Vercel domain
5. Deploy

---

## Notes for Claude Code

- Always check `src/hooks/` before writing data-fetching logic in a component — the hook probably already exists or should be created there.
- The `exercises` field in `workout_logs` is `jsonb` — treat it as `Exercise[]` where `Exercise = { name: string, sets: number, reps: number, weight_kg: number }`.
- `logged_date` is a `date` (not `timestamptz`) — compare with `new Date().toISOString().split('T')[0]` for today's date.
- XP is never manually written — it comes from triggers. Only read `xp_total` from `profiles`.
- Call `supabase.rpc('update_streak', { p_user_id })` after any successful insert into any log table.
- The leaderboard is always computed live — no cached or pre-aggregated table.
- OpenRouter key is client-side exposed (prefixed `VITE_`). This is acceptable for a small friend-group app. If you later add rate limiting or want to hide the key, proxy through a Vercel Edge Function.
