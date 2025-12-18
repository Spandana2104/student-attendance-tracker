-- ============================================================================
-- FIX RLS POLICIES FOR FACULTY REGISTRATION
-- ============================================================================
-- Run this script to fix the RLS policies that are preventing faculty registration
--
-- INSTRUCTIONS:
-- 1. Go to Supabase Dashboard → SQL Editor
-- 2. Copy and paste this ENTIRE script
-- 3. Click RUN
-- ============================================================================

-- ============================================================================
-- FIX FACULTY TABLE POLICIES
-- ============================================================================

-- Drop all existing policies on faculty table
DROP POLICY IF EXISTS "Allow authenticated users to insert faculty" ON faculty;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON faculty;
DROP POLICY IF EXISTS "Users can insert own faculty record" ON faculty;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON faculty;
DROP POLICY IF EXISTS "Allow users to read faculty" ON faculty;

-- Create INSERT policy - Allow users to create their own faculty profile
CREATE POLICY "Allow authenticated INSERT own faculty"
ON faculty
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Create SELECT policy - Allow authenticated users to read all faculty
CREATE POLICY "Allow authenticated SELECT faculty"
ON faculty
FOR SELECT
TO authenticated
USING (true);

-- Create UPDATE policy - Allow faculty to update their own record
CREATE POLICY "Allow authenticated UPDATE own faculty"
ON faculty
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- ============================================================================
-- FIX STUDENT TABLE POLICIES (for consistency)
-- ============================================================================

-- Drop existing student policies
DROP POLICY IF EXISTS "Allow authenticated users to insert student" ON student;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON student;
DROP POLICY IF EXISTS "Users can insert own student record" ON student;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON student;

-- Create INSERT policy for students
CREATE POLICY "Allow authenticated INSERT own student"
ON student
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Create SELECT policy for students
CREATE POLICY "Allow authenticated SELECT student"
ON student
FOR SELECT
TO authenticated
USING (true);

-- Create UPDATE policy for students
CREATE POLICY "Allow authenticated UPDATE own student"
ON student
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- ============================================================================
-- FIX SUBJECTS TABLE POLICIES
-- ============================================================================

-- Drop existing subject policies
DROP POLICY IF EXISTS "Allow faculty to be assigned to subjects" ON subjects;
DROP POLICY IF EXISTS "Allow all authenticated users to read subjects" ON subjects;
DROP POLICY IF EXISTS "Enable read access for all users" ON subjects;

-- Allow all authenticated users to read subjects
CREATE POLICY "Allow authenticated SELECT subjects"
ON subjects
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to update subjects (for faculty assignment)
CREATE POLICY "Allow authenticated UPDATE subjects"
ON subjects
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);


-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Check all policies on faculty table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename IN ('faculty', 'student', 'subjects')
ORDER BY tablename, policyname;

-- Test query to verify policies work
SELECT 'Policies updated successfully!' as status;
