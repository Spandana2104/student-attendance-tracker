-- =====================================================
-- VERIFY AND FIX SUBJECT LINKING FOR FACULTY
-- =====================================================
-- This script verifies the RPC function exists and works correctly
-- =====================================================

-- 1. Check if the function exists
SELECT 
    proname as function_name,
    pg_get_function_arguments(oid) as arguments,
    prosecdef as is_security_definer,
    proowner::regrole as owner
FROM pg_proc
WHERE proname = 'assign_faculty_to_subjects';

-- 2. Drop and recreate the function to ensure it's correct
DROP FUNCTION IF EXISTS public.assign_faculty_to_subjects(bigint, bigint[]);
DROP FUNCTION IF EXISTS public.assign_faculty_to_subjects(integer, integer[]);

-- 3. Create the function with proper error handling
CREATE OR REPLACE FUNCTION public.assign_faculty_to_subjects(
  p_faculty_id bigint,
  p_subject_ids bigint[]
)
RETURNS TABLE (
  subject_id bigint,
  subject_code text,
  success boolean,
  message text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_subject_id bigint;
  v_subject_code text;
  v_subject_name text;
  v_rows_updated integer;
BEGIN
  -- Loop through each subject ID in the array
  FOREACH v_subject_id IN ARRAY p_subject_ids
  LOOP
    BEGIN
      -- Get subject details
      SELECT subject_code, subject_name 
      INTO v_subject_code, v_subject_name
      FROM public.subjects
      WHERE subject_id = v_subject_id;
      
      -- Check if subject exists
      IF v_subject_code IS NULL THEN
        -- Subject not found
        subject_id := v_subject_id;
        subject_code := 'Unknown';
        success := false;
        message := 'Subject not found with ID: ' || v_subject_id;
        RETURN NEXT;
        CONTINUE;
      END IF;
      
      -- Update the subject to assign it to the faculty
      UPDATE public.subjects
      SET faculty_id = p_faculty_id
      WHERE subject_id = v_subject_id;
      
      GET DIAGNOSTICS v_rows_updated = ROW_COUNT;
      
      -- Check if update actually happened
      IF v_rows_updated = 0 THEN
        -- Update didn't affect any rows (might be RLS issue or already assigned)
        subject_id := v_subject_id;
        subject_code := v_subject_code;
        success := false;
        message := 'Update failed - no rows affected (check RLS or if already assigned)';
        RETURN NEXT;
        CONTINUE;
      END IF;
      
      -- Return success result
      subject_id := v_subject_id;
      subject_code := v_subject_code;
      success := true;
      message := 'Subject assigned successfully';
      RETURN NEXT;
      
    EXCEPTION WHEN OTHERS THEN
      -- Catch any errors and return them
      subject_id := v_subject_id;
      subject_code := COALESCE(v_subject_code, 'Unknown');
      success := false;
      message := 'Error: ' || SQLERRM;
      RETURN NEXT;
    END;
  END LOOP;
  
  RETURN;
END;
$$;

-- 4. Grant execute permission
GRANT EXECUTE ON FUNCTION public.assign_faculty_to_subjects(bigint, bigint[]) TO authenticated;

-- 5. Verify the function was created
SELECT 
    proname as function_name,
    pg_get_function_arguments(oid) as arguments,
    prosecdef as is_security_definer
FROM pg_proc
WHERE proname = 'assign_faculty_to_subjects';

-- 6. Check RLS on subjects table (should allow UPDATE for the function)
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'subjects'
ORDER BY cmd, policyname;

-- 7. Test the function (uncomment and modify with actual IDs to test)
/*
-- Example test (replace with actual faculty_id and subject_ids):
SELECT * FROM public.assign_faculty_to_subjects(
  1::bigint,  -- Replace with actual faculty_id
  ARRAY[1, 2]::bigint[]  -- Replace with actual subject_ids
);
*/

