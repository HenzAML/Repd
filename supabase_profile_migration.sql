-- Profile Feature Migration
-- Run this in your Supabase SQL Editor

-- ─── personal_records ────────────────────────────────────────────────────────
create table if not exists public.personal_records (
  id                     uuid default gen_random_uuid() primary key,
  user_id                uuid references auth.users(id) on delete cascade not null,
  exercise_name          text not null,
  one_rep_max_kg         numeric,
  heaviest_set_weight_kg numeric,
  heaviest_set_reps      integer,
  achieved_date          date not null default current_date,
  is_manual              boolean not null default false,
  created_at             timestamptz default now(),
  updated_at             timestamptz default now(),
  unique(user_id, exercise_name)
);

alter table public.personal_records enable row level security;

create policy "pr_own_access" on public.personal_records
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "pr_group_read" on public.personal_records
  for select using (
    exists (
      select 1 from public.group_members gm1
      join public.group_members gm2 on gm1.group_id = gm2.group_id
      where gm1.user_id = auth.uid()
        and gm2.user_id = personal_records.user_id
        and gm2.user_id <> auth.uid()
    )
  );

-- ─── fitness_goals ────────────────────────────────────────────────────────────
create table if not exists public.fitness_goals (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references auth.users(id) on delete cascade not null,
  title         text not null,
  type          text not null default 'custom'
                  check (type in ('weight', 'body_fat', 'custom')),
  target_value  numeric,
  current_value numeric,
  unit          text,
  target_date   date,
  status        text not null default 'active'
                  check (status in ('active', 'completed', 'abandoned')),
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

alter table public.fitness_goals enable row level security;

create policy "goal_own_access" on public.fitness_goals
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "goal_group_read" on public.fitness_goals
  for select using (
    exists (
      select 1 from public.group_members gm1
      join public.group_members gm2 on gm1.group_id = gm2.group_id
      where gm1.user_id = auth.uid()
        and gm2.user_id = fitness_goals.user_id
        and gm2.user_id <> auth.uid()
    )
  );

-- ─── allow group members to read each other's workout_logs (for profile stats) ─
do $$ begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'workout_logs' and policyname = 'wl_group_read'
  ) then
    execute $policy$
      create policy "wl_group_read" on public.workout_logs
        for select using (
          auth.uid() = user_id or
          exists (
            select 1 from public.group_members gm1
            join public.group_members gm2 on gm1.group_id = gm2.group_id
            where gm1.user_id = auth.uid()
              and gm2.user_id = workout_logs.user_id
              and gm2.user_id <> auth.uid()
          )
        )
    $policy$;
  end if;
end $$;

-- ─── allow group members to read each other's profiles ───────────────────────
do $$ begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'profiles' and policyname = 'profile_group_read'
  ) then
    execute $policy$
      create policy "profile_group_read" on public.profiles
        for select using (
          auth.uid() = id or
          exists (
            select 1 from public.group_members gm1
            join public.group_members gm2 on gm1.group_id = gm2.group_id
            where gm1.user_id = auth.uid()
              and gm2.user_id = profiles.id
              and gm2.user_id <> auth.uid()
          )
        )
    $policy$;
  end if;
end $$;
