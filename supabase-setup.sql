-- Run this once in Supabase: Project > SQL Editor > New query > Run

create table if not exists app_state (
  user_id uuid references auth.users(id) on delete cascade primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table app_state enable row level security;

create policy "Users can view own data"
  on app_state for select
  using (auth.uid() = user_id);

create policy "Users can insert own data"
  on app_state for insert
  with check (auth.uid() = user_id);

create policy "Users can update own data"
  on app_state for update
  using (auth.uid() = user_id);

-- Email/password auth is already on by default in a new Supabase project.
-- Optional: Authentication > Providers > Email > turn OFF "Confirm email"
-- if you don't want to click a confirmation link the first time you sign up
-- (fine for personal single-user use).
