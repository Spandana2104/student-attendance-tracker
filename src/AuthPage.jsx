// src/AuthPage.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'
import { useParams } from 'react-router-dom';

const DEPARTMENTS = ['Computer Science', 'Information Science and Engineering', 'Data Science', 'Cybersecurity', 'Electronics & Communication'];

export default function AuthPage() {
    const { userType } = useParams(); 
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('') 
    const [department, setDepartment] = useState(''); // Ensure department state is defined
    const [usn, setUsn] = useState(''); // Ensure usn state is defined
    const [selectedSubjectIds, setSelectedSubjectIds] = useState([]); // Changed to array for multiple subjects
    const [selectedStudentSubjectIds, setSelectedStudentSubjectIds] = useState([]);
    const [availableSubjects, setAvailableSubjects] = useState([]) 
    const [isRegistering, setIsRegistering] = useState(false)
    const [loadingSubjects, setLoadingSubjects] = useState(true)
    const [showPassword, setShowPassword] = useState(false);
    
    const isFaculty = userType === 'faculty';

    if (!userType) window.location.href = '/'; 

    useEffect(() => {
        async function fetchSubjects() {
            try {
                const { data, error } = await supabase
                    .from('subjects')
                    .select('subject_id, subject_code, subject_name');
                
                if (error) throw error;

                setAvailableSubjects(data || []);
            } catch (error) {
                console.error("Error fetching available subjects:", error);
                alert("Could not load subject list.");
            } finally {
                setLoadingSubjects(false);
            }
        }
        fetchSubjects();
    }, [isFaculty]);

    // Handler for faculty subject selection (max 2)
    const handleFacultySubjectToggle = (subjectId) => {
        setSelectedSubjectIds(prev => {
            if (prev.includes(subjectId)) {
                // If already selected, remove it
                return prev.filter(id => id !== subjectId);
            } else if (prev.length < 2) {
                // If less than 2 selected, add it
                return [...prev, subjectId];
            } else {
                // If already 2 selected, don't add more
                alert('You can select a maximum of 2 subjects.');
                return prev;
            }
        });
    };

    const handleStudentSubjectToggle = (subjectId) => {
        setSelectedStudentSubjectIds(prev => {
            if (prev.includes(subjectId)) {
                return prev.filter(id => id !== subjectId);
            }
            return [...prev, subjectId];
        });
    };

    async function handleAuth(e) {
        e.preventDefault()
        
        if (!isRegistering) {
            // --- LOGIN LOGIC ---
            try {
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email: email,
                    password: password,
                })
                if (signInError) throw new Error(`Login Error: ${signInError.message}`);
            } catch (error) {
                alert(error.message)
            }
            return;
        }

        // --- REGISTRATION LOGIC ---
        try {
            // 1. Pre-validation (before creating auth user)
            if (!name || name.trim() === '') {
                throw new Error("Name is required for registration.");
            }
            if (!department || department.trim() === '') {
                throw new Error("Department is required for registration.");
            }
            if (!isFaculty) {
                if (!usn || usn.trim() === '') {
                    throw new Error("Student registration requires a USN.");
                }
                if (selectedStudentSubjectIds.length === 0) {
                    throw new Error("Please select at least one subject you want to enroll in.");
                }
            }
            
            // 2. Validation and Domain Check
            const isCorrectDomain = email.endsWith('@university.edu') || 
                                    email.endsWith('@university.fau') ||
                                    email.endsWith('@cambridge.edu.in'); 
            
            if (isFaculty && !isCorrectDomain) {
                throw new Error("Faculty registration requires a university-affiliated email (@university.edu, @university.fau, or @cambridge.edu.in).");
            }
            if (isFaculty && selectedSubjectIds.length === 0) { 
                 throw new Error("Please select at least one subject you will be teaching (maximum 2).");
            }
            
            // 3. Perform Supabase Auth Sign Up FIRST
            // Pass metadata to help database triggers (if any) create profile
            const { data: authData, error: signUpError } = await supabase.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        name: name.trim(),
                        department: department,
                        usn: !isFaculty ? usn.trim() : null,
                        is_faculty: isFaculty,
                        subject_id: isFaculty ? selectedSubjectIds : null // Changed to array
                    }
                }
            });

            if (signUpError) {
                console.error("Signup error details:", signUpError);
                console.error("Full signup error:", JSON.stringify(signUpError, null, 2));
                
                // Provide more helpful error messages
                let errorMessage = signUpError.message || 'Unknown error';
                
                // Check for specific error types
                if (errorMessage.includes('Database error') || signUpError.status === 500) {
                    // This is a database trigger error - provide detailed instructions
                    const triggerFixInstructions = `
DATABASE TRIGGER ERROR DETECTED

Your database has a trigger that automatically creates profiles when users sign up, but it's failing.

TO FIX THIS:
1. Go to your Supabase Dashboard → SQL Editor
2. Run one of these solutions:

OPTION A - Fix the trigger to use metadata:
-- Check your current trigger and update it to access user metadata:
-- The metadata is available in: NEW.raw_user_meta_data

OPTION B - Temporarily disable the trigger:
-- Find and disable the trigger on auth.users that creates profiles
-- Then the app will handle profile creation manually

OPTION C - Make trigger handle missing data gracefully:
-- Update the trigger to only create profile if all required data exists
-- Or make it create a minimal profile and let the app update it

Check Supabase Logs (Dashboard → Logs) for the exact database error.
                    `;
                    console.error(triggerFixInstructions);
                    errorMessage = `Database trigger is failing. See console for fix instructions. Error: ${errorMessage}`;
                } else if (errorMessage.includes('duplicate') || errorMessage.includes('already exists')) {
                    errorMessage = `User already exists: ${errorMessage}`;
                } else if (errorMessage.includes('constraint') || errorMessage.includes('violates')) {
                    errorMessage = `Database constraint error: ${errorMessage}. Please check that all required fields are provided.`;
                }
                
                throw new Error(`Signup Error: ${errorMessage}`);
            }
            
            // Verify user was created
            if (!authData?.user?.id) {
                throw new Error("Failed to create user account. Please try again.");
            }
            
            const userId = authData.user.id;
            
            // 4. Prepare Profile Insertion Data
            const profileTable = isFaculty ? 'faculty' : 'student';
            
            const profileDataToInsert = {
                user_id: userId, // CRITICAL: Link to auth.users
                email: email, 
                name: name.trim(),
            };
            
            // Add department for faculty, USN for students
            if (isFaculty) {
                profileDataToInsert.department = department;
            } else {
                profileDataToInsert.usn = usn.trim();
                // Note: If student table doesn't have department field, remove the next line
                // Uncomment if student table has department column:
                // profileDataToInsert.department = department;
            }

            // 5. Check if profile already exists (in case database trigger created it)
            const { data: existingProfile, error: checkError } = await supabase
                .from(profileTable)
                .select(isFaculty ? 'faculty_id' : 'student_id')
                .eq('user_id', userId)
                .maybeSingle();
            
            let profileInsertData = existingProfile;
            
            // If profile doesn't exist, create it
            if (!existingProfile) {
                const { data: newProfile, error: profileInsertError } = await supabase
                    .from(profileTable)
                    .insert(profileDataToInsert)
                    .select(isFaculty ? 'faculty_id' : 'student_id') 
                    .single();
                
                if (profileInsertError) {
                    console.error("Profile insert error:", profileInsertError);
                    console.error("Full error details:", JSON.stringify(profileInsertError, null, 2));
                    console.error("Attempted data:", profileDataToInsert);
                    throw new Error(`Database error saving new user: ${profileInsertError.message || profileInsertError.details || profileInsertError.hint || "Unknown error"}`);
                }
                
                profileInsertData = newProfile;
            }
            
            if (!profileInsertData || (!profileInsertData.faculty_id && !profileInsertData.student_id)) {
                throw new Error("Profile was not found or created properly. Please contact support.");
            }
            
            // 6A. Link Subjects (Only for Faculty) - Now handles multiple subjects
            let subjectLinkingFailed = false;
            let subjectLinkingErrorMessage = "";
            if (isFaculty && selectedSubjectIds.length > 0 && profileInsertData) {
                const profileId = profileInsertData.faculty_id; 
                
                if (!profileId) {
                    throw new Error("Faculty ID is missing. Cannot link subjects.");
                }
                
                try {
                    // Convert subject IDs to numbers (in case they're strings)
                    const numericSubjectIds = selectedSubjectIds.map(id => Number(id));
                    
                    console.log("Attempting to link subjects:", {
                        faculty_id: profileId,
                        subject_ids: numericSubjectIds,
                        original_ids: selectedSubjectIds
                    });
                    
                    // Use RPC function to assign faculty to subjects (bypasses RLS)
                    const { data: assignmentResults, error: rpcError } = await supabase
                        .rpc('assign_faculty_to_subjects', {
                            p_faculty_id: Number(profileId),
                            p_subject_ids: numericSubjectIds
                        });
                    
                    console.log("RPC response:", { assignmentResults, rpcError });
                    
                    if (rpcError) {
                        // An actual network/DB error on the RPC call itself
                        console.error("RPC assignment error:", rpcError);
                        console.error("Full RPC error details:", JSON.stringify(rpcError, null, 2));
                        subjectLinkingFailed = true;
                        subjectLinkingErrorMessage = `Failed to assign subjects: ${rpcError.message || rpcError.details || 'Unknown error'}.`;
                    } else {
                        // Check results
                        if (assignmentResults && assignmentResults.length > 0) {
                            const failedAssignments = assignmentResults.filter(r => r.success === false);
                            const successfulAssignments = assignmentResults.filter(r => r.success);
                            
                            if (failedAssignments.length > 0) {
                                console.warn("Some subjects failed to assign:", failedAssignments);
                                subjectLinkingFailed = true;
                                subjectLinkingErrorMessage = `Some subjects could not be assigned: ${failedAssignments.map(f => f.message || 'Unknown reason').join(', ')}.`;
                            } else {
                                console.log("All subjects assigned successfully:", assignmentResults);
                                console.log(`Successfully assigned ${successfulAssignments.length} subjects.`);
                                subjectLinkingFailed = false; // Explicitly set to false on success
                            }
                        } else if (numericSubjectIds.length > 0) {
                            // The RPC succeeded without error, but returned NULL or []. 
                            // Since subjects were selected, we assume failure for safety.
                            console.warn("RPC returned no confirmation data, but subjects were selected. Assuming link failure.");
                            subjectLinkingFailed = true;
                            subjectLinkingErrorMessage = "Subject assignment failed. Function returned no confirmation data.";
                        } 
                    }
                    
                } catch (error) {
                    console.error("Subject assignment error:", error);
                    console.error("Error stack:", error.stack);
                    subjectLinkingFailed = true;
                    subjectLinkingErrorMessage = `Subject assignment error: ${error.message || 'Unknown error'}.`;
                }
            }
            
            // 6B. Enroll student into selected subjects
            if (!isFaculty && profileInsertData?.student_id) {
                const today = new Date().toISOString().split('T')[0];
                const enrollmentPayload = selectedStudentSubjectIds.map(subjectId => ({
                    student_id: profileInsertData.student_id,
                    subject_id: subjectId,
                    enrollment_date: today
                }));

                const { error: enrollmentError } = await supabase
                    .from('enrollment')
                    .insert(enrollmentPayload);

                if (enrollmentError) {
                    console.error("Enrollment insert error:", enrollmentError);
                    throw new Error(`Profile created but subject enrollment failed: ${enrollmentError.message || enrollmentError.details || "Unknown error"}.`);
                }
            }

            // 7. Success message (check if subject linking failed)
            if (subjectLinkingFailed) {
                console.error("Subject linking failed with message:", subjectLinkingErrorMessage);
                alert(`Registration successful! However, we couldn't automatically link all the subjects. Your profile has been created. Please contact an administrator to manually assign the subjects. Details: ${subjectLinkingErrorMessage}`);
            } else {
                alert('Registration successful! Check your email for confirmation.');
            }
            // Reset form
            setEmail('');
            setPassword('');
            setName('');
            setDepartment('');
            setUsn('');
            setSelectedSubjectIds([]); // Reset to empty array
            setSelectedStudentSubjectIds([]);
            setIsRegistering(false);

        } catch (error) {
            // Catch-all block: Log error details and show specific message to the user
            console.error("Registration Workflow Error:", error);
            console.error("Error stack:", error.stack);
            
            // Show the error message to user
            alert(`Registration Failed: ${error.message || "Unknown error occurred"}`);
        }
    }

    const title = isFaculty ? 'Faculty Access' : 'Student Access';
    const registerText = isRegistering ? 'Register' : 'Login';
    
    return (
        <div className="login-container">
            <button onClick={() => window.history.back()} style={{ marginBottom: '20px' }}>
                &larr; Back to Home
            </button>
            
            <h2>{title}</h2>

            <div className="login-toggle" style={{ marginBottom: '20px' }}>
                <button 
                    onClick={() => setIsRegistering(false)}
                    className={!isRegistering ? 'active' : ''}
                >
                    Login
                </button>
                <button 
                    onClick={() => setIsRegistering(true)}
                    className={isRegistering ? 'active' : ''}
                >
                    Register
                </button>
            </div>
            
            <form onSubmit={handleAuth}>
                
                <div className="register-fields">
                    {isRegistering && (
                        <>
                            <label htmlFor="reg-name">Name:</label>
                            <input 
                                id="reg-name"
                                type="text" 
                                value={name} 
                                onChange={(e) => setName(e.target.value)} 
                                required 
                            />
                            
                            {/* Department Dropdown for both Faculty/Student */}
                            <label htmlFor="reg-dept">Department: </label>
                            <select 
                                id="reg-dept"
                                value={department} 
                                onChange={(e) => setDepartment(e.target.value)} 
                                required
                                style={{ marginBottom: '15px' }} 
                            >
                                <option value="" disabled>---Choose Your Department---</option> 
                                {DEPARTMENTS.map(dept => (
                                    <option key={dept} value={dept}>{dept}</option>
                                ))}
                            </select>
                            
                            {/* USN Field (Students Only) */}
                            {!isFaculty && (
                                <>
                                    <label htmlFor="reg-usn">USN:</label>
                                    <input 
                                        id="reg-usn"
                                        type="text" 
                                        value={usn} 
                                        onChange={(e) => setUsn(e.target.value)} 
                                        required 
                                    />
                                </>
                            )}
                        </>
                    )}
                    
                    <label htmlFor="reg-email">Email:</label>
                    <input 
                        id="reg-email"
                        type="email" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        required 
                    />
                    
                    <label htmlFor="reg-password">Password:</label>
                    <div style={{ position: 'relative', marginBottom: '15px' }}> 
                        <input 
                            id="reg-password"
                            type={showPassword ? 'text' : 'password'} 
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            required 
                            style={{ paddingRight: '40px' }}
                        />
                        {/* Show/Hide Toggle Button */}
                        <button 
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            style={{ 
                                position: 'absolute', 
                                right: '5px', 
                                top: '50%', 
                                transform: 'translateY(-50%)',
                                padding: '5px',
                                background: 'transparent',
                                border: 'none',
                                cursor: 'pointer',
                                color: 'var(--color-text-muted)',
                                fontWeight: 'bold'
                            }}
                        >
                            {showPassword ? 'HIDE' : 'SHOW'}
                        </button>
                    </div>
                </div>
                
                {/* Subject selection for Faculty */}
                {isRegistering && isFaculty && (
                    <div className="subject-register-select">
                        <label>Subjects to Teach (Select 1-2):</label>
                        {loadingSubjects ? (
                            <p>Loading subjects...</p>
                        ) : (
                            <div className="subject-checkbox-list">
                                {availableSubjects.map((subject) => (
                                    <label key={subject.subject_id} style={{ display: 'block', marginBottom: '8px' }}>
                                        <input
                                            type="checkbox"
                                            value={subject.subject_id}
                                            checked={selectedSubjectIds.includes(subject.subject_id)}
                                            onChange={() => handleFacultySubjectToggle(subject.subject_id)}
                                        />
                                        <span style={{ marginLeft: '8px' }}>
                                            {subject.subject_code} - {subject.subject_name}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        )}
                        {selectedSubjectIds.length > 0 && (
                            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '8px' }}>
                                Selected: {selectedSubjectIds.length} / 2 subjects
                            </p>
                        )}
                    </div>
                )}

                {/* Subject selection for Students */}
                {isRegistering && !isFaculty && (
                    <div className="subject-register-select">
                        <label>Subjects to Enroll:</label>
                        {loadingSubjects ? (
                            <p>Loading subjects...</p>
                        ) : (
                            <div className="subject-checkbox-list">
                                {availableSubjects.map((subject) => (
                                    <label key={subject.subject_id} style={{ display: 'block', marginBottom: '8px' }}>
                                        <input
                                            type="checkbox"
                                            value={subject.subject_id}
                                            checked={selectedStudentSubjectIds.includes(subject.subject_id)}
                                            onChange={() => handleStudentSubjectToggle(subject.subject_id)}
                                        />
                                        <span style={{ marginLeft: '8px' }}>
                                            {subject.subject_code} - {subject.subject_name}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                <button type="submit">{registerText}</button>
            </form>
        </div>
    )
}