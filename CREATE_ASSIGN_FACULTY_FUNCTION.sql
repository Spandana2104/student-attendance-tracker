-- =====================================================
-- CREATE RPC FUNCTION FOR AUTOMATIC FACULTY SUBJECT ASSIGNMENT
-- =====================================================
-- This function automatically links faculty to subjects during registration
-- It bypasses RLS using SECURITY DEFINER
-- =====================================================

-- Drop the function if it exists (with both bigint and integer versions)
DROP FUNCTION IF EXISTS public.assign_faculty_to_subjects(bigint, bigint[]);
DROP FUNCTION IF EXISTS public.assign_faculty_to_subjects(integer, integer[]);

-- Create the function with SECURITY DEFINER (bypasses RLS)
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
BEGIN
  -- Loop through each subject ID in the array
  FOREACH v_subject_id IN ARRAY p_subject_ids
  LOOP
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
      message := 'Subject not found';
      RETURN NEXT;
      CONTINUE;
    END IF;
    
    -- Update the subject to assign it to the faculty
    UPDATE public.subjects
    SET faculty_id = p_faculty_id
    WHERE subject_id = v_subject_id;
    
    -- Return success result
    subject_id := v_subject_id;
    subject_code := v_subject_code;
    success := true;
    message := 'Subject assigned successfully';
    RETURN NEXT;
  END LOOP;
  
  RETURN;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.assign_faculty_to_subjects(bigint, bigint[]) TO authenticated;

-- Verify the function was created
SELECT 
    proname as function_name,
    prosecdef as is_security_definer,
    proargtypes::regtype[] as argument_types
FROM pg_proc
WHERE proname = 'assign_faculty_to_subjects';

