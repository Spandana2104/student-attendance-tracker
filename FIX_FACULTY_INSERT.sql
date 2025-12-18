-- =====================================================
-- FIX: Allow Faculty to be Inserted During Registration
-- =====================================================
-- This script fixes RLS policies so faculty can be inserted
-- into the faculty table during registration
-- =====================================================

-- 1. Enable RLS on faculty table (if not already enabled)
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;

-- 2. Drop all existing INSERT policies on faculty table
DROP POLICY IF EXISTS "Allow authenticated users to insert faculty" ON public.faculty;
DROP POLICY IF EXISTS "Allow authenticated INSERT own faculty" ON public.faculty;
DROP POLICY IF EXISTS "Allow faculty insert with matching email" ON public.faculty;
DROP POLICY IF EXISTS "Allow user to insert own faculty profile" ON public.faculty;
DROP POLICY IF EXISTS "TEST: Allow all faculty insert" ON public.faculty;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.faculty;
DROP POLICY IF EXISTS "Users can insert own faculty record" ON public.faculty;

-- 3. Create a simple INSERT policy that allows authenticated users to insert their own profile
CREATE POLICY "Allow authenticated INSERT own faculty"
ON public.faculty
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 4. Ensure SELECT policy exists so faculty can read their own profile
DROP POLICY IF EXISTS "Allow authenticated read of faculty" ON public.faculty;
DROP POLICY IF EXISTS "Allow faculty to read their own profile" ON public.faculty;
DROP POLICY IF EXISTS "Allow authenticated SELECT faculty" ON public.faculty;

CREATE POLICY "Allow authenticated SELECT faculty"
ON public.faculty
FOR SELECT
TO authenticated
USING (true);

-- 5. Verify the policies
SELECT 
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'faculty'
ORDER BY cmd, policyname;

