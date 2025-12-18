# Troubleshooting Guide: Database Error on Signup

## The Problem
You're getting "Database error saving new user" when trying to register. This happens during `supabase.auth.signUp()`, which means something in your database is trying to automatically create a profile and failing.

## Step 1: Check Supabase Logs (MOST IMPORTANT)

1. Go to your **Supabase Dashboard**
2. Click on **Logs** in the left sidebar
3. Click on **Postgres Logs** or **API Logs**
4. Look for errors around the time you tried to register
5. **Copy the exact error message** - it will tell us what's failing

The error will look something like:
- `ERROR: null value in column "xxx" violates not-null constraint`
- `ERROR: function xxx() does not exist`
- `ERROR: trigger xxx failed`

## Step 2: Check for Database Functions

Run this in **SQL Editor**:

```sql
-- Find all functions that might be creating profiles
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
```

## Step 3: Check for Webhooks

1. Go to **Database** → **Webhooks** (if available)
2. Or go to **Settings** → **API** → **Webhooks**
3. Check if there are any webhooks configured for `auth.users` INSERT events

## Step 4: Check Table Constraints

The error might be a constraint violation. Run this:

```sql
-- Check required fields on faculty table
SELECT column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'faculty'
  AND is_nullable = 'NO';

-- Check required fields on student table
SELECT column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'student'
  AND is_nullable = 'NO';
```

## Step 5: Try to Access auth.users (System Table)

Even though you can't see it in the UI, try running this in SQL Editor:

```sql
-- Try to see if there's a trigger on auth.users
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'auth'
  AND event_object_table = 'users';
```

If you get results, that's your trigger! You can disable it with:
```sql
ALTER TABLE auth.users DISABLE TRIGGER trigger_name_here;
```

## Quick Workaround (If You Can't Find the Source)

If you can't find the trigger/function causing the issue, you can try this workaround:

1. **Temporarily disable email confirmation** in Supabase:
   - Go to **Authentication** → **Settings**
   - Turn off **Enable email confirmations**
   - This might bypass some automatic processes

2. **Or create a minimal profile first**, then update it:
   - Modify the code to create a profile with minimal data first
   - Then update it with full data

## What to Share

When asking for help, share:
1. The exact error from Supabase Logs
2. Results from the SQL queries above
3. Any webhooks you have configured

