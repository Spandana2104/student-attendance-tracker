-- =====================================================
-- FIX FOR DATABASE TRIGGER ERROR ON USER SIGNUP
-- =====================================================
-- This file contains SQL scripts to fix the database trigger
-- that's causing signup failures.
--
-- INSTRUCTIONS:
-- 1. Open Supabase Dashboard → SQL Editor
-- 2. Copy and run the appropriate solution below
-- =====================================================

-- =====================================================
-- SOLUTION 1: Check if trigger exists and view it
-- =====================================================
-- First, let's see what triggers exist on auth.users
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND event_object_schema = 'auth';

-- =====================================================
-- SOLUTION 2: Disable the problematic trigger temporarily
-- =====================================================
-- Replace 'trigger_name_here' with the actual trigger name from Solution 1
-- Example: 'handle_new_user' or 'create_user_profile'

-- DISABLE TRIGGER (replace trigger_name_here):
-- ALTER TABLE auth.users DISABLE TRIGGER trigger_name_here;

-- =====================================================
-- SOLUTION 3: Delete the trigger (if you want to handle profiles manually)
-- =====================================================
-- Replace 'trigger_name_here' with the actual trigger name

-- DROP TRIGGER IF EXISTS trigger_name_here ON auth.users;

-- =====================================================
-- SOLUTION 4: Fix the trigger to use user metadata
-- =====================================================
-- This creates/updates a trigger that properly accesses user metadata
-- Replace 'trigger_name_here' with your trigger name

/*
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_meta JSONB;
    user_name TEXT;
    user_department TEXT;
    user_usn TEXT;
    is_faculty BOOLEAN;
BEGIN
    -- Get user metadata
    user_meta := NEW.raw_user_meta_data;
    user_name := user_meta->>'name';
    user_department := user_meta->>'department';
    user_usn := user_meta->>'usn';
    is_faculty := (user_meta->>'is_faculty')::boolean;
    
    -- Only create profile if we have minimum required data
    -- OR create a minimal profile that the app can update later
    IF is_faculty THEN
        -- Create faculty profile (with or without department)
        INSERT INTO public.faculty (user_id, email, name, department)
        VALUES (
            NEW.id,
            NEW.email,
            COALESCE(user_name, ''),
            COALESCE(user_department, '')
        )
        ON CONFLICT (user_id) DO NOTHING;
    ELSE
        -- Create student profile (require USN)
        IF user_usn IS NOT NULL THEN
            INSERT INTO public.student (user_id, email, name, usn)
            VALUES (
                NEW.id,
                NEW.email,
                COALESCE(user_name, ''),
                user_usn
            )
            ON CONFLICT (user_id) DO NOTHING;
        END IF;
        -- If USN is missing, don't create profile - let the app handle it
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create or replace the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user();
*/

-- =====================================================
-- SOLUTION 5: Make trigger optional (only create if data exists)
-- =====================================================
-- This version only creates a profile if all required data is present
-- Otherwise, it does nothing and lets the app handle profile creation

/*
CREATE OR REPLACE FUNCTION handle_new_user_optional()
RETURNS TRIGGER AS $$
DECLARE
    user_meta JSONB;
    user_name TEXT;
    user_department TEXT;
    user_usn TEXT;
    is_faculty BOOLEAN;
BEGIN
    user_meta := NEW.raw_user_meta_data;
    user_name := user_meta->>'name';
    user_department := user_meta->>'department';
    user_usn := user_meta->>'usn';
    is_faculty := (user_meta->>'is_faculty')::boolean;
    
    -- Only proceed if we have minimum required data
    IF is_faculty AND user_name IS NOT NULL AND user_department IS NOT NULL THEN
        INSERT INTO public.faculty (user_id, email, name, department)
        VALUES (NEW.id, NEW.email, user_name, user_department)
        ON CONFLICT (user_id) DO NOTHING;
    ELSIF NOT is_faculty AND user_name IS NOT NULL AND user_usn IS NOT NULL THEN
        INSERT INTO public.student (user_id, email, name, usn)
        VALUES (NEW.id, NEW.email, user_name, user_usn)
        ON CONFLICT (user_id) DO NOTHING;
    END IF;
    -- If data is missing, do nothing - app will handle it
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user_optional();
*/

-- =====================================================
-- NOTES:
-- =====================================================
-- 1. The app is already set up to create profiles manually
-- 2. If you disable/remove the trigger, registration will work
-- 3. If you fix the trigger, it can work alongside the app
-- 4. Check Supabase Logs for exact error messages
-- 5. Test after making changes

