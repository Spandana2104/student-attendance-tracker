-- ============================================================================
-- CLEANUP ORPHANED USERS AND FACULTY RECORDS
-- ============================================================================
-- This script helps clean up users who are in auth.users but not properly
-- linked to faculty/student tables, or vice versa
--
-- INSTRUCTIONS:
-- 1. Go to Supabase Dashboard → SQL Editor  
-- 2. Run each section carefully
-- 3. Verify before deleting
-- ============================================================================

-- ============================================================================
-- PART 1: FIND ORPHANED AUTH USERS
-- ============================================================================
-- Find users in auth.users who don't have corresponding faculty/student records

-- Check auth users without faculty records
SELECT 
    au.id as user_id,
    au.email,
    au.created_at,
    au.raw_user_meta_data->>'is_faculty' as is_faculty,
    f.faculty_id
FROM auth.users au
LEFT JOIN faculty f ON au.id = f.user_id
WHERE au.raw_user_meta_data->>'is_faculty' = 'true'
  AND f.faculty_id IS NULL
ORDER BY au.created_at DESC;

-- Check auth users without student records  
SELECT 
    au.id as user_id,
    au.email,
    au.created_at,
    au.raw_user_meta_data->>'is_faculty' as is_faculty,
    s.student_id
FROM auth.users au
LEFT JOIN student s ON au.id = s.user_id
WHERE (au.raw_user_meta_data->>'is_faculty' = 'false' OR au.raw_user_meta_data->>'is_faculty' IS NULL)
  AND s.student_id IS NULL
ORDER BY au.created_at DESC;


-- ============================================================================
-- PART 2: FIND ORPHANED FACULTY/STUDENT RECORDS
-- ============================================================================
-- Find faculty/student records without corresponding auth users

-- Check faculty without auth users
SELECT 
    f.faculty_id,
    f.email,
    f.name,
    f.user_id,
    au.id as auth_user_id
FROM faculty f
LEFT JOIN auth.users au ON f.user_id = au.id
WHERE au.id IS NULL;

-- Check students without auth users
SELECT 
    s.student_id,
    s.usn,
    s.name,
    s.user_id,
    au.id as auth_user_id
FROM student s
LEFT JOIN auth.users au ON s.user_id = au.id
WHERE au.id IS NULL;


-- ============================================================================
-- PART 3: DELETE SPECIFIC USER (USE WITH CAUTION)
-- ============================================================================
-- To delete a specific user completely, use their EMAIL

-- Example: Delete snehav.23ise@cambridge.edu.in
-- UNCOMMENT AND MODIFY THE EMAIL BELOW:

/*
DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'snehav.23ise@cambridge.edu.in'; -- CHANGE THIS EMAIL
BEGIN
    -- Get user_id from auth.users
    SELECT id INTO v_user_id 
    FROM auth.users 
    WHERE email = v_email;
    
    IF v_user_id IS NOT NULL THEN
        -- Delete from faculty table (if exists)
        DELETE FROM faculty WHERE user_id = v_user_id OR email = v_email;
        RAISE NOTICE 'Deleted from faculty table for email: %', v_email;
        
        -- Delete from student table (if exists)
        DELETE FROM student WHERE user_id = v_user_id;
        RAISE NOTICE 'Deleted from student table for email: %', v_email;
        
        -- Delete from auth.users
        DELETE FROM auth.users WHERE id = v_user_id;
        RAISE NOTICE 'Deleted from auth.users for email: %', v_email;
        
        RAISE NOTICE 'User % completely removed', v_email;
    ELSE
        RAISE NOTICE 'User with email % not found in auth.users', v_email;
    END IF;
END $$;
*/


-- ============================================================================
-- PART 4: CREATE MISSING FACULTY RECORD FOR EXISTING AUTH USER
-- ============================================================================
-- If auth user exists but faculty record is missing, create it

/*
-- Example: Create faculty record for existing auth user
-- UNCOMMENT AND MODIFY:

INSERT INTO faculty (user_id, email, name, department)
SELECT 
    au.id,
    au.email,
    au.raw_user_meta_data->>'name',
    'ISE' -- CHANGE TO ACTUAL DEPARTMENT
FROM auth.users au
WHERE au.email = 'snehav.23ise@cambridge.edu.in' -- CHANGE EMAIL
  AND NOT EXISTS (
      SELECT 1 FROM faculty f WHERE f.user_id = au.id
  );
*/


-- ============================================================================
-- PART 5: FIX RLS POLICIES (IF NEEDED)
-- ============================================================================
-- Ensure faculty table has proper INSERT policy

DROP POLICY IF EXISTS "Allow authenticated users to insert faculty" ON faculty;

CREATE POLICY "Allow authenticated users to insert faculty"
ON faculty
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

COMMENT ON POLICY "Allow authenticated users to insert faculty" ON faculty IS
'Allows authenticated users to create their own faculty profile during registration';


-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Count total users vs faculty vs students
SELECT 
    (SELECT COUNT(*) FROM auth.users WHERE raw_user_meta_data->>'is_faculty' = 'true') as auth_faculty_count,
    (SELECT COUNT(*) FROM faculty) as faculty_table_count,
    (SELECT COUNT(*) FROM auth.users WHERE raw_user_meta_data->>'is_faculty' != 'true' OR raw_user_meta_data->>'is_faculty' IS NULL) as auth_student_count,
    (SELECT COUNT(*) FROM student) as student_table_count;

-- List all faculty with their auth status
SELECT 
    f.faculty_id,
    f.email,
    f.name,
    f.department,
    CASE WHEN au.id IS NOT NULL THEN 'Auth Exists' ELSE 'Auth Missing' END as auth_status,
    COUNT(s.subject_id) as assigned_subjects
FROM faculty f
LEFT JOIN auth.users au ON f.user_id = au.id
LEFT JOIN subjects s ON s.faculty_id = f.faculty_id
GROUP BY f.faculty_id, f.email, f.name, f.department, au.id
ORDER BY f.faculty_id;
