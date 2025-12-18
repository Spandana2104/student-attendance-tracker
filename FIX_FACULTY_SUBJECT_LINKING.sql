-- =====================================================
-- FIX: Create RPC function to assign faculty to subjects
-- =====================================================
-- This function bypasses RLS to allow faculty registration
-- to link subjects automatically
-- =====================================================

-- Drop the function if it exists
DROP FUNCTION IF EXISTS public.assign_faculty_to_subjects(bigint, bigint[]);

-- Create the function with SECURITY DEFINER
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
AS $$
DECLARE
  v_subject_id bigint;
  v_subject_code text;
BEGIN
  -- Loop through each subject ID and update it
  FOREACH v_subject_id IN ARRAY p_subject_ids
  LOOP
    -- Get subject code for the result
    SELECT subject_code INTO v_subject_code
    FROM public.subjects
    WHERE subject_id = v_subject_id;
    
    -- Update the subject to assign it to the faculty
    UPDATE public.subjects
    SET faculty_id = p_faculty_id
    WHERE subject_id = v_subject_id;
    
    -- Return success result
    subject_id := v_subject_id;
    subject_code := COALESCE(v_subject_code, 'Unknown');
    success := true;
    message := 'Subject assigned successfully';
    RETURN NEXT;
  END LOOP;
  
  RETURN;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.assign_faculty_to_subjects(bigint, bigint[]) TO authenticated;

-- =====================================================
-- ALTERNATIVE: If you prefer single subject assignment
-- =====================================================
-- Use this if faculty can only select one subject

/*
DROP FUNCTION IF EXISTS public.assign_faculty_to_subject(bigint, bigint);

CREATE OR REPLACE FUNCTION public.assign_faculty_to_subject(
  p_faculty_id bigint,
  p_subject_id bigint
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.subjects
  SET faculty_id = p_faculty_id
  WHERE subject_id = p_subject_id;
  
  RETURN FOUND;
END;
$$;

GRANT EXECUTE ON FUNCTION public.assign_faculty_to_subject(bigint, bigint) TO authenticated;
*/

