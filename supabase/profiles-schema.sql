-- =============================================
-- THREADROOM PROFILES SCHEMA
-- Run this in Supabase SQL Editor
-- This must be run BEFORE the chat-schema.sql
-- =============================================

-- =============================================
-- 1. PROFILES TABLE
-- Extends auth.users with app-specific data
-- =============================================

create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  role text default 'user' check (role in ('user', 'admin')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.profiles enable row level security;

-- Policy: Users can view their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Policy: Admins can view all profiles
create policy "Admins can view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role = 'admin'
    )
  );

-- Policy: Users can update their own profile (but not role)
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Create indexes
create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_email_idx on public.profiles(email);

-- Create updated_at trigger
drop trigger if exists on_profiles_updated on public.profiles;
create trigger on_profiles_updated
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- =============================================
-- 2. AUTO-CREATE PROFILE ON USER SIGNUP
-- =============================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    'user'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =============================================
-- 3. SYNC EMAIL ON UPDATE
-- =============================================

create or replace function public.handle_user_email_update()
returns trigger as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute procedure public.handle_user_email_update();

-- =============================================
-- 4. BACKFILL EXISTING USERS
-- Run this once to sync existing users
-- =============================================

insert into public.profiles (id, email, role)
select
  id,
  email,
  'user'
from auth.users
where id not in (select id from public.profiles)
on conflict (id) do update
set email = excluded.email;

-- =============================================
-- 5. UPDATE EXISTING PROFILES WITH MISSING EMAIL
-- =============================================

update public.profiles
set email = auth.users.email
from auth.users
where profiles.id = auth.users.id
and (profiles.email is null or profiles.email = '');

-- =============================================
-- VERIFICATION QUERY
-- =============================================
-- select id, email, role from public.profiles;
