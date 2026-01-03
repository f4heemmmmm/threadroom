-- =============================================
-- THREADROOM CHAT SCHEMA
-- Run this in Supabase SQL Editor
-- =============================================

-- =============================================
-- 0. HELPER FUNCTION (if not exists)
-- =============================================

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- =============================================
-- 1. CONVERSATIONS TABLE
-- One conversation per user-product pair
-- =============================================

create table if not exists public.conversations (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Ensure one conversation per user-product pair
  unique(user_id, product_id)
);

-- Enable Row Level Security
alter table public.conversations enable row level security;

-- Policy: Users can view their own conversations
create policy "Users can view own conversations"
  on public.conversations for select
  using (auth.uid() = user_id);

-- Policy: Admins can view all conversations
create policy "Admins can view all conversations"
  on public.conversations for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

-- Policy: Authenticated users can create conversations for themselves
create policy "Users can create own conversations"
  on public.conversations for insert
  with check (auth.uid() = user_id);

-- Create indexes
create index if not exists conversations_user_id_idx on public.conversations(user_id);
create index if not exists conversations_product_id_idx on public.conversations(product_id);
create index if not exists conversations_updated_at_idx on public.conversations(updated_at desc);

-- Create updated_at trigger
drop trigger if exists on_conversations_updated on public.conversations;
create trigger on_conversations_updated
  before update on public.conversations
  for each row execute procedure public.handle_updated_at();

-- =============================================
-- 2. MESSAGES TABLE
-- =============================================

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  is_read boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.messages enable row level security;

-- Policy: Users can view messages in their own conversations
create policy "Users can view messages in own conversations"
  on public.messages for select
  using (
    exists (
      select 1 from public.conversations
      where conversations.id = messages.conversation_id
      and conversations.user_id = auth.uid()
    )
  );

-- Policy: Admins can view all messages
create policy "Admins can view all messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

-- Policy: Authenticated users can insert messages in their conversations
create policy "Users can send messages in own conversations"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations
      where conversations.id = messages.conversation_id
      and conversations.user_id = auth.uid()
    )
  );

-- Policy: Admins can insert messages in any conversation
create policy "Admins can send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

-- Policy: Admins can update messages (mark as read)
create policy "Admins can update messages"
  on public.messages for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role = 'admin'
    )
  );

-- Policy: Users can update messages in their conversations (mark as read)
create policy "Users can update messages in own conversations"
  on public.messages for update
  using (
    exists (
      select 1 from public.conversations
      where conversations.id = messages.conversation_id
      and conversations.user_id = auth.uid()
    )
  );

-- Create indexes
create index if not exists messages_conversation_id_idx on public.messages(conversation_id);
create index if not exists messages_sender_id_idx on public.messages(sender_id);
create index if not exists messages_created_at_idx on public.messages(created_at);
create index if not exists messages_is_read_idx on public.messages(is_read) where is_read = false;

-- =============================================
-- 3. FUNCTION TO UPDATE CONVERSATION TIMESTAMP
-- =============================================

create or replace function public.update_conversation_timestamp()
returns trigger as $$
begin
  update public.conversations
  set updated_at = timezone('utc'::text, now())
  where id = new.conversation_id;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_message_created on public.messages;
create trigger on_message_created
  after insert on public.messages
  for each row execute procedure public.update_conversation_timestamp();

-- =============================================
-- VERIFICATION QUERY
-- =============================================
-- select * from public.conversations;
-- select * from public.messages;
