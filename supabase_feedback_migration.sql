-- Feedback wall migration
-- Run this in your Supabase SQL Editor

create table if not exists public.feedbacks (
  id         uuid default gen_random_uuid() primary key,
  user_id    uuid references auth.users(id) on delete cascade not null,
  content    text not null check (char_length(content) <= 500),
  created_at timestamptz default now()
);

alter table public.feedbacks enable row level security;

-- Everyone can read all feedbacks
create policy "feedbacks_select_all" on public.feedbacks
  for select using (true);

-- Users can only insert their own
create policy "feedbacks_insert_own" on public.feedbacks
  for insert with check (auth.uid() = user_id);

-- Users can delete their own
create policy "feedbacks_delete_own" on public.feedbacks
  for delete using (auth.uid() = user_id);
