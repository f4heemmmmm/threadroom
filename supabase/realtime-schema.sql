-- =============================================
-- THREADROOM REALTIME SCHEMA
-- Run this in Supabase SQL Editor AFTER chat-schema.sql
-- =============================================

-- =============================================
-- 1. ENABLE REALTIME FOR MESSAGES TABLE
-- This allows clients to subscribe to message changes
-- =============================================

-- Enable realtime for the messages table
-- Note: In Supabase dashboard, you can also enable this via:
-- Database > Replication > Select "messages" table

alter publication supabase_realtime add table public.messages;

-- =============================================
-- 2. ENABLE REALTIME FOR CONVERSATIONS TABLE
-- For tracking conversation updates (typing, etc.)
-- =============================================

alter publication supabase_realtime add table public.conversations;

-- =============================================
-- VERIFICATION
-- =============================================
-- Check if tables are added to realtime publication:
-- select * from pg_publication_tables where pubname = 'supabase_realtime';
