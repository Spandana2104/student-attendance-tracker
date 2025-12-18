-- =====================================================
-- MANUAL FIX FOR EXISTING FACULTY SUBJECT ASSIGNMENTS
-- =====================================================
-- This script helps manually assign subjects to faculty who registered
-- but weren't assigned subjects due to the previous RLS policy issue
-- =====================================================

-- 1. First, let's see all faculty who have no subjects assigned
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

-- 2. View all available subjects that are not yet assigned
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

-- 3. Template for manually assigning subjects to a faculty member
-- Replace the placeholders with actual values from your database

/*
-- STEP 1: Find the faculty_id for a specific faculty member
SELECT faculty_id, name, email, department 
FROM faculty 
WHERE email = 'faculty_email@example.com';

-- STEP 2: After getting the faculty_id, use it to assign subjects
-- Replace FACULTY_ID with the actual faculty_id from step 1
-- Replace SUBJECT_ID_1, SUBJECT_ID_2 with actual subject IDs they should teach
UPDATE subjects 
SET faculty_id = FACULTY_ID  -- Replace with actual faculty_id
WHERE subject_id IN (SUBJECT_ID_1, SUBJECT_ID_2)  -- Replace with actual subject IDs
AND (faculty_id IS NULL OR faculty_id = FACULTY_ID);  -- Safety check

-- STEP 3: Verify the assignment
SELECT 
    s.subject_id,
    s.subject_code,
    s.subject_name,
    s.department,
    f.name as faculty_name,
    f.email as faculty_email
FROM subjects s
JOIN faculty f ON s.faculty_id = f.faculty_id
WHERE f.email = 'faculty_email@example.com';
*/

-- 4. Example of how to assign subjects to a specific faculty
-- Uncomment and modify with actual data to use

/*
-- Example: Assign subjects to a faculty member
-- First, find the faculty ID
SELECT faculty_id, name, email 
FROM faculty 
WHERE email = 'snehav.23ise@cambridge.edu.in';

-- Then assign subjects (replace 5 with actual faculty_id, and 3,4 with actual subject_ids)
UPDATE subjects 
SET faculty_id = 5  -- Replace with actual faculty_id
WHERE subject_id IN (3, 4)  -- Replace with actual subject IDs
AND (faculty_id IS NULL OR faculty_id = 5);  -- Safety check

-- Verify assignment
SELECT 
    s.subject_id,
    s.subject_code,
    s.subject_name,
    s.department,
    f.name as faculty_name,
    f.email as faculty_email
FROM subjects s
JOIN faculty f ON s.faculty_id = f.faculty_id
WHERE f.faculty_id = 5;
*/

-- 5. Bulk assignment example (use with caution)
-- This assigns specific subjects to specific faculty
-- Uncomment and modify as needed

/*
-- Example bulk assignment
UPDATE subjects SET faculty_id = 1 WHERE subject_id = 1 AND faculty_id IS NULL;
UPDATE subjects SET faculty_id = 1 WHERE subject_id = 2 AND faculty_id IS NULL;
UPDATE subjects SET faculty_id = 2 WHERE subject_id = 3 AND faculty_id IS NULL;
UPDATE subjects SET faculty_id = 2 WHERE subject_id = 4 AND faculty_id IS NULL;
*/

-- 6. Check all faculty and their assigned subjects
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
