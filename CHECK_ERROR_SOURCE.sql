-- =====================================================
-- COMPREHENSIVE DATABASE DIAGNOSTICS
-- =====================================================
-- Run this to find the source of the error
-- =====================================================

-- 1. Find ALL triggers in your database
SELECT 
    'TRIGGER' as object_type,
    trigger_schema as schema_name,
    trigger_name as object_name,
    event_object_table as table_name,
    event_manipulation as event_type,
    LEFT(action_statement, 200) as definition_preview
FROM information_schema.triggers
ORDER BY trigger_schema, event_object_table;

-- 2. Find ALL functions that might be related
SELECT 
    'FUNCTION' as object_type,
    routine_schema as schema_name,
    routine_name as object_name,
    NULL as table_name,
    routine_type as event_type,
    LEFT(routine_definition, 200) as definition_preview
FROM information_schema.routines
WHERE routine_schema IN ('public', 'auth')
ORDER BY routine_schema, routine_name;

-- 3. Check table constraints that might be causing issues
SELECT 
    'CONSTRAINT' as object_type,
    table_schema as schema_name,
    constraint_name as object_name,
    table_name,
    constraint_type as event_type,
    NULL as definition_preview
FROM information_schema.table_constraints
WHERE table_schema = 'public'
  AND table_name IN ('faculty', 'student')
ORDER BY table_name, constraint_type;

-- 4. Check for NOT NULL constraints on faculty table
SELECT 
    column_name,
    is_nullable,
    data_type,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'faculty'
  AND is_nullable = 'NO'
ORDER BY ordinal_position;

-- 5. Check for NOT NULL constraints on student table
SELECT 
    column_name,
    is_nullable,
    data_type,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'student'
  AND is_nullable = 'NO'
ORDER BY ordinal_position;

