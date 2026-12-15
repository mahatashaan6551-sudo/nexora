-- NEXORA Supabase Database Schema & RLS Policies
-- Execute this script in your Supabase SQL Editor

-- 1. Profiles Table
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  email text,
  avatar_url text,
  xp integer default 0,
  level integer default 1,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Study Notes Table
create table if not exists public.study_notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  content text not null,
  subject text not null,
  tags text[] default '{}',
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Study Tasks Table
create table if not exists public.study_tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  subject text not null,
  due_date text,
  completed boolean default false,
  priority text default 'medium'
);

-- 4. Quiz Results Table
create table if not exists public.quiz_results (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  quiz_title text not null,
  score integer not null,
  total_questions integer not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Learning Progress Table
create table if not exists public.learning_progress (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  category text not null,
  completed_items integer default 0,
  total_items integer default 10,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Achievements Table
create table if not exists public.achievements (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  description text,
  earned_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) on all user-owned tables
alter table public.profiles enable row level security;
alter table public.study_notes enable row level security;
alter table public.study_tasks enable row level security;
alter table public.quiz_results enable row level security;
alter table public.learning_progress enable row level security;
alter table public.achievements enable row level security;

-- RLS Policies (Users can only access their own private records)
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Users can manage own study notes" on public.study_notes for all using (auth.uid() = user_id);
create policy "Users can manage own study tasks" on public.study_tasks for all using (auth.uid() = user_id);
create policy "Users can manage own quiz results" on public.quiz_results for all using (auth.uid() = user_id);
create policy "Users can manage own learning progress" on public.learning_progress for all using (auth.uid() = user_id);
create policy "Users can manage own achievements" on public.achievements for all using (auth.uid() = user_id);

-- 7. Search History Table
create table if not exists public.search_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  query text not null,
  filter text default 'All',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.search_history enable row level security;

create policy "Users can manage own search history" on public.search_history for all using (auth.uid() = user_id);

-- 8. Extended Profile Columns (Safe idempotent alter)
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists interests text[] default '{}';
alter table public.profiles add column if not exists avatar_id text default 'shield';
alter table public.profiles add column if not exists avatar_color text default 'blue';

-- 9. User Settings, Personalization & Notification Preferences
create table if not exists public.user_settings (
  user_id uuid references auth.users on delete cascade primary key,
  app_preferences jsonb default '{}'::jsonb,
  learning_personalization jsonb default '{}'::jsonb,
  notification_preferences jsonb default '{}'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_settings enable row level security;
create policy "Users can manage own user settings" on public.user_settings for all using (auth.uid() = user_id);

-- 10. Notifications Table
create table if not exists public.notifications (
  id text primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  message text not null,
  category text not null,
  read boolean default false,
  dedup_key text,
  action_intent jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notifications enable row level security;
create policy "Users can manage own notifications" on public.notifications for all using (auth.uid() = user_id);

-- 11. Smart Reminders Table
create table if not exists public.smart_reminders (
  id text primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  description text default '',
  datetime text not null,
  repeat text default 'once',
  enabled boolean default true,
  linked_module text,
  last_triggered_at timestamp with time zone,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.smart_reminders enable row level security;
create policy "Users can manage own smart reminders" on public.smart_reminders for all using (auth.uid() = user_id);


