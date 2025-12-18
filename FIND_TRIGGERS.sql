-- =====================================================
-- FIND ALL TRIGGERS IN YOUR DATABASE
-- =====================================================
-- This will help us locate the problematic trigger
-- Copy and paste this into Supabase SQL Editor
-- =====================================================

-- Find ALL triggers in your database
SELECT 
    trigger_schema,
    trigger_name,
    event_object_table,
    event_object_schema,
    event_manipulation,
    action_statement
FROM information_schema.triggers
ORDER BY trigger_schema, event_object_table, trigger_name;

-- =====================================================
-- SPECIFIC SEARCHES
-- =====================================================

-- Check for triggers on faculty table
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'faculty'
  AND event_object_schema = 'public';

-- Check for triggers on student table
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'student'
  AND event_object_schema = 'public';

-- Check for triggers on auth schema (system tables)
SELECT 
    trigger_name,
    event_object_table,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'auth';

-- =====================================================
-- FIND FUNCTIONS THAT MIGHT BE CALLED
-- =====================================================

-- Find all functions that might be related
SELECT 
    routine_schema,
    routine_name,
    routine_type
FROM information_schema.routines
WHERE routine_schema IN ('public', 'auth')
  AND (routine_name LIKE '%user%' 
       OR routine_name LIKE '%profile%'
       OR routine_name LIKE '%faculty%'
       OR routine_name LIKE '%student%')
ORDER BY routine_schema, routine_name;

