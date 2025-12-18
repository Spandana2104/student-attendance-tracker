import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';

// Import all pages and utilities
import FacultyDashboard from './FacultyDashboard.jsx'
import AttendancePage from './AttendancePage.jsx'
import SubjectReportPage from './SubjectReportPage.jsx'
import StudentDashboard from './StudentDashboard.jsx'
import EditAttendancePage from './EditAttendancePage.jsx' 
import HomePage from './HomePage.jsx'; 
import AuthPage from './AuthPage.jsx'; 
// FIX: Assume useTheme is a DEFAULT export and remove curly braces for stability
import { useTheme } from './useTheme.js' 
import ThemeToggleButton from './ThemeToggleButton.jsx'

// --- Helper Component 1: Connects Subject ID from URL to Component Props ---
const SubjectWrapper = ({ Component }) => {
  const { subjectId } = useParams();
  const id = parseInt(subjectId);
  
  return <Component subjectId={id} onBack={() => window.history.back()} />;
};

// --- Helper Component 2: Connects USN from URL to Edit Page ---
const EditWrapper = () => {
  const { usn } = useParams();
  
  return (
    <EditAttendancePage 
      studentUSN={usn}
      studentName={`Student ${usn}`} 
      onBackToReport={() => window.history.back()} 
    />
  );
};


// --- Main Application Component ---
export default function App() {
  const [session, setSession] = useState(null)
  const [theme, setTheme] = useTheme() // This line executes the hook

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })
    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
  }, [])
  
  const user = session?.user;
  
  // PRIORITY 1: Use explicit metadata (set during registration)
  const metadataFacultyFlag = user?.user_metadata?.is_faculty;
  
  // PRIORITY 2: Domain check (only for users registered before metadata was implemented)
  const isFacultyByDomain =
    !!user &&
    (user.email.endsWith('@university.edu') ||
      user.email.endsWith('@university.fau') ||
      user.email.endsWith('@cambridge.edu.in'));
  
  // Decision logic: 
  // - If metadata exists (true/false), use it (trust the registration choice)
  // - If metadata is undefined/null, fall back to domain check (backward compatibility)
  const isFaculty = session && (
    metadataFacultyFlag === true || 
    (metadataFacultyFlag === undefined && isFacultyByDomain)
  );
  const isStudent = session && !isFaculty;
  
  // Define the base component structure that wraps the routes
  const AppShell = ({ children }) => (
    <div className="app-container">
      {children}
    </div>
  );

  // --- Protected Routes (User is Authenticated) ---
  if (session) {
    return (
      <BrowserRouter>
        <AppShell>
          <Routes>
            {isStudent ? (
              <>
                <Route
                  path="/"
                  element={<StudentDashboard user={user} onLogout={() => supabase.auth.signOut()} />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </>
            ) : (
              <>
                <Route path="/" element={<FacultyDashboard user={user} />} />
                <Route path="/attendance/:subjectId" element={<SubjectWrapper Component={AttendancePage} />} />
                <Route path="/report/:subjectId" element={<SubjectWrapper Component={SubjectReportPage} />} />
                <Route path="/edit/:usn" element={<EditWrapper />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </>
            )}
          </Routes>
        </AppShell>
      </BrowserRouter>
    );
  }
  
  // --- Public Routes (User is NOT Authenticated) ---
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          {/* New Home Page (Landing Page) */}
          <Route path="/" element={<HomePage />} /> 
          
          {/* New Authentication Page (Handles Login/Register for Faculty/Student) */}
          <Route path="/auth/:userType" element={<AuthPage />} />
          
          {/* Fallback to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  )
}