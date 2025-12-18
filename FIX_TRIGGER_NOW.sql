-- =====================================================
-- QUICK FIX: Disable the problematic trigger
-- =====================================================
-- Copy and paste this entire script into Supabase SQL Editor
-- Then click "Run" to execute it
-- =====================================================

-- Step 1: Find the trigger name
-- This will show you all triggers on auth.users
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND event_object_schema = 'auth';

-- Step 2: Disable the trigger (uncomment and run after you see the trigger name)
-- Common trigger names: 'on_auth_user_created', 'handle_new_user', 'create_user_profile'
-- Replace 'YOUR_TRIGGER_NAME' with the actual name from Step 1

-- Example (uncomment the line that matches your trigger):
-- ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created;
-- ALTER TABLE auth.users DISABLE TRIGGER handle_new_user;
-- ALTER TABLE auth.users DISABLE TRIGGER create_user_profile;

-- OR if you want to delete it completely:
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- DROP TRIGGER IF EXISTS handle_new_user ON auth.users;
-- DROP TRIGGER IF EXISTS create_user_profile ON auth.users;

-- =====================================================
-- ALTERNATIVE: If you want to keep the trigger but fix it
-- =====================================================
-- Uncomment and run this to create a fixed version:

/*
-- First, drop the old trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create a new function that handles missing data gracefully
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Do nothing - let the app handle profile creation
    -- This prevents the trigger from failing
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger (but it won't do anything)
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user();
*/

