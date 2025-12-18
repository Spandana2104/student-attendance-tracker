-- ============================================================================
-- CREATE RPC FUNCTION FOR FACULTY SUBJECT ASSIGNMENT
-- ============================================================================
-- This function bypasses RLS policies and allows faculty to be assigned
-- to subjects during registration automatically
--
-- INSTRUCTIONS:
-- 1. Go to Supabase Dashboard → SQL Editor
-- 2. Copy and paste this entire script
-- 3. Execute it
-- ============================================================================

-- Create function to assign faculty to subjects
CREATE OR REPLACE FUNCTION assign_faculty_to_subjects(
    p_faculty_id INTEGER,
    p_subject_ids INTEGER[]
)
RETURNS TABLE(
    subject_id INTEGER,
    subject_code TEXT,
    subject_name TEXT,
    success BOOLEAN,
    message TEXT
)
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
    v_subject_id INTEGER;
    v_subject_record RECORD;
BEGIN
    -- Loop through each subject_id
    FOREACH v_subject_id IN ARRAY p_subject_ids
    LOOP
        -- Get subject details
        SELECT s.subject_id, s.subject_code, s.subject_name
        INTO v_subject_record
        FROM subjects s
        WHERE s.subject_id = v_subject_id;
        
        -- Check if subject exists
        IF NOT FOUND THEN
            RETURN QUERY SELECT 
                v_subject_id,
                NULL::TEXT,
                NULL::TEXT,
                FALSE,
                'Subject not found'::TEXT;
            CONTINUE;
        END IF;
        
        -- Try to update the subject
        BEGIN
            UPDATE subjects
            SET faculty_id = p_faculty_id
            WHERE subject_id = v_subject_id;
            
            -- Return success
            RETURN QUERY SELECT 
                v_subject_record.subject_id,
                v_subject_record.subject_code,
                v_subject_record.subject_name,
                TRUE,
                'Successfully assigned'::TEXT;
                
        EXCEPTION WHEN OTHERS THEN
            -- Return error
            RETURN QUERY SELECT 
                v_subject_record.subject_id,
                v_subject_record.subject_code,
                v_subject_record.subject_name,
                FALSE,
                SQLERRM::TEXT;
        END;
    END LOOP;
    
    RETURN;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION assign_faculty_to_subjects(INTEGER, INTEGER[]) TO authenticated;

-- Add comment
COMMENT ON FUNCTION assign_faculty_to_subjects(INTEGER, INTEGER[]) IS 
'Assigns a faculty member to multiple subjects, bypassing RLS policies. Used during faculty registration.';


-- ============================================================================
-- TEST THE FUNCTION
-- ============================================================================
-- Example usage (uncomment and modify with actual values to test):
-- SELECT * FROM assign_faculty_to_subjects(
--     5,              -- faculty_id
--     ARRAY[3, 4]     -- subject_ids
-- );

-- ============================================================================
-- VERIFICATION
-- ============================================================================
-- Check if function was created successfully
SELECT 
    proname as function_name,
    prosecdef as is_security_definer,
    pg_get_functiondef(oid) as function_definition
FROM pg_proc 
WHERE proname = 'assign_faculty_to_subjects';
