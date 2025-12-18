# Faculty Subject Linking Fix Instructions

This document provides instructions on how to fix the issue where faculty subjects are not getting linked to the subjects table during registration.

## Problem Summary

The issue occurs because:
1. Row Level Security (RLS) policies on the subjects table were preventing faculty assignment
2. The RPC function for assigning faculty to subjects had errors
3. Error handling in the frontend was not providing clear feedback

## Solution Files

Three files have been created to fix this issue:

1. `FIX_FACULTY_SUBJECT_LINKING_COMPLETE.sql` - Updates the database function and RLS policies
2. `MANUAL_FIX_FACULTY_SUBJECTS.sql` - Helps manually assign subjects to faculty who registered before the fix
3. Updated `src/AuthPage.jsx` - Improves error handling and feedback

## Implementation Steps

### Step 1: Apply Database Fixes

1. Log into your Supabase dashboard
2. Navigate to the SQL Editor
3. Open and run `FIX_FACULTY_SUBJECT_LINKING_COMPLETE.sql`
   - This will:
     - Recreate the `assign_faculty_to_subjects` RPC function with better error handling
     - Fix RLS policies on the subjects table
     - Grant proper permissions

### Step 2: Test the Fix

1. Register a new faculty account
2. Select subjects during registration
3. Verify that the subjects are properly linked by:
   - Logging in as the faculty member
   - Checking if subjects appear in their dashboard

### Step 3: Fix Existing Faculty Accounts (if needed)

If faculty members registered before this fix and their subjects weren't linked:

1. Run the queries in `MANUAL_FIX_FACULTY_SUBJECTS.sql` to identify faculty with unassigned subjects
2. Manually assign subjects using the templates provided in the file

## Verification

After applying the fixes:

1. New faculty registrations should automatically link selected subjects
2. Faculty should see their assigned subjects in their dashboard
3. Faculty should be able to take attendance for their subjects

## Troubleshooting

If issues persist:

1. Check Supabase logs for any error messages
2. Verify that the RPC function exists:
   ```sql
   SELECT * FROM pg_proc WHERE proname = 'assign_faculty_to_subjects';
   ```
3. Check RLS policies on the subjects table:
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'subjects';
   ```

## Contact

If you continue to experience issues, please contact the development team with:
- Screenshots of the error
- Steps to reproduce the issue
- Any relevant log messages from the browser console or Supabase logs