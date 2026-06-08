-- Nutrition targets & sugar tracking migration
-- Run this in your Supabase SQL Editor

-- Add fat and sugar daily targets to profiles
alter table public.profiles
  add column if not exists fat_target    integer not null default 65,
  add column if not exists sugar_target  integer not null default 50;

-- Add sugar tracking to meal logs
alter table public.meal_logs
  add column if not exists sugar_g numeric not null default 0;
