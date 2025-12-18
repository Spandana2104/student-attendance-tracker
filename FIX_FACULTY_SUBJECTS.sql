-- ============================================================================
-- FIX FACULTY SUBJECT ASSIGNMENT ISSUE
-- ============================================================================
-- This script fixes the issue where faculty cannot be assigned to subjects
-- during registration due to Row Level Security (RLS) policies.
--
-- INSTRUCTIONS:
-- 1. Go to Supabase Dashboard → SQL Editor
-- 2. Copy and paste this entire script
-- 3. Execute it
-- ============================================================================

-- ============================================================================
-- PART 1: FIX RLS POLICIES (PERMANENT SOLUTION)
-- ============================================================================
-- This allows authenticated users to update the subjects table
-- so faculty can be assigned to subjects during registration

-- Drop existing restrictive policy if it exists
DROP POLICY IF EXISTS "Allow faculty to be assigned to subjects" ON subjects;

-- Create new policy to allow authenticated users to update subjects
CREATE POLICY "Allow faculty to be assigned to subjects"
ON subjects
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Also ensure faculty can read all subjects during registration
DROP POLICY IF EXISTS "Allow all authenticated users to read subjects" ON subjects;

CREATE POLICY "Allow all authenticated users to read subjects"
ON subjects
FOR SELECT
TO authenticated
USING (true);

COMMENT ON POLICY "Allow faculty to be assigned to subjects" ON subjects IS 
'Allows authenticated users to update subjects table for faculty assignment during registration';

COMMENT ON POLICY "Allow all authenticated users to read subjects" ON subjects IS 
'Allows authenticated users to view all subjects for selection during registration';


-- ============================================================================
-- PART 2: MANUALLY ASSIGN SUBJECTS TO EXISTING FACULTY (TEMPORARY FIX)
-- ============================================================================
-- Use this section to manually assign subjects to faculty who registered
-- but weren't assigned subjects due to the RLS policy issue

-- First, let's see all faculty who have no subjects assigned
SELECT 
    f.faculty_id,
    f.name,
    f.email,
    f.department,
    COUNT(s.subject_id) as assigned_subjects_count
FROM faculty f
LEFT JOIN subjects s ON s.faculty_id = f.faculty_id
GROUP BY f.faculty_id, f.name, f.email, f.department
HAVING COUNT(s.subject_id) = 0
ORDER BY f.faculty_id;

-- View all available subjects
SELECT 
    subject_id,
    subject_code,
    subject_name,
    department,
    faculty_id,
    CASE 
        WHEN faculty_id IS NULL THEN 'Unassigned'
        ELSE 'Assigned'
    END as status
FROM subjects
ORDER BY department, subject_code;


-- ============================================================================
-- MANUAL ASSIGNMENT FOR SPECIFIC FACULTY
-- ============================================================================
-- EXAMPLE: Assign subjects to snehav.23ise@cambridge.edu.in
-- REPLACE THE VALUES BELOW WITH ACTUAL DATA FROM YOUR DATABASE

-- Step 1: Find the faculty_id for snehav.23ise
-- RUN THIS FIRST to get the faculty_id:
SELECT faculty_id, name, email, department 
FROM faculty 
WHERE email = 'snehav.23ise@cambridge.edu.in';

-- Step 2: After getting the faculty_id from above query, use it below
-- EXAMPLE: If faculty_id = 5, and they want subjects with IDs 3 and 4

-- UPDATE subjects 
-- SET faculty_id = 5  -- REPLACE 5 with actual faculty_id from Step 1
-- WHERE subject_id IN (3, 4)  -- REPLACE with actual subject IDs they selected
-- AND department = 'ISE';  -- Optional: ensure same department

-- Step 3: Verify the assignment
-- SELECT 
--     s.subject_id,
--     s.subject_code,
--     s.subject_name,
--     s.department,
--     f.name as faculty_name,
--     f.email as faculty_email
-- FROM subjects s
-- JOIN faculty f ON s.faculty_id = f.faculty_id
-- WHERE f.email = 'snehav.23ise@cambridge.edu.in';


-- ============================================================================
-- GENERIC TEMPLATE FOR ANY FACULTY
-- ============================================================================
-- Use this template to assign subjects to ANY faculty

-- Template:
-- UPDATE subjects 
-- SET faculty_id = <FACULTY_ID>  -- Get from faculty table
-- WHERE subject_id IN (<SUBJECT_ID_1>, <SUBJECT_ID_2>)  -- Subject IDs to assign
-- AND (faculty_id IS NULL OR faculty_id = <FACULTY_ID>);  -- Only unassigned or already assigned to this faculty


-- ============================================================================
-- PART 3: VERIFICATION QUERIES
-- ============================================================================

-- Check all faculty and their assigned subjects
SELECT 
    f.faculty_id,
    f.name as faculty_name,
    f.email,
    f.department,
    s.subject_id,
    s.subject_code,
    s.subject_name
FROM faculty f
LEFT JOIN subjects s ON s.faculty_id = f.faculty_id
ORDER BY f.faculty_id, s.subject_code;

-- Check for subjects without assigned faculty
SELECT 
    subject_id,
    subject_code,
    subject_name,
    department
FROM subjects
WHERE faculty_id IS NULL
ORDER BY department, subject_code;

-- Count subjects per faculty
SELECT 
    f.name as faculty_name,
    f.email,
    f.department,
    COUNT(s.subject_id) as total_subjects
FROM faculty f
LEFT JOIN subjects s ON s.faculty_id = f.faculty_id
GROUP BY f.faculty_id, f.name, f.email, f.department
ORDER BY total_subjects DESC, f.name;


-- ============================================================================
-- PART 4: CLEANUP (OPTIONAL)
-- ============================================================================
-- Use these queries if you need to unassign or reassign subjects

-- Unassign a subject from faculty
-- UPDATE subjects 
-- SET faculty_id = NULL 
-- WHERE subject_id = <SUBJECT_ID>;

-- Reassign a subject to different faculty
-- UPDATE subjects 
-- SET faculty_id = <NEW_FACULTY_ID> 
-- WHERE subject_id = <SUBJECT_ID>;


-- ============================================================================
-- NOTES:
-- ============================================================================
-- 1. The RLS policy changes (PART 1) are PERMANENT and will fix the issue
--    for all future faculty registrations
--
-- 2. Manual assignments (PART 2) are only needed for faculty who registered
--    before the RLS policy was fixed
--
-- 3. Always verify your changes using the queries in PART 3
--
-- 4. Keep this file for reference in case you need to make similar changes
--    in the future
-- ============================================================================
