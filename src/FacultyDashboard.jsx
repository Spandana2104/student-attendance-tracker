// src/FacultyDashboard.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'
import { Link } from 'react-router-dom';

export default function FacultyDashboard({ user }) {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [facultyName, setFacultyName] = useState('')

  useEffect(() => {
    async function fetchSubjects() {
      try {
        setLoading(true)
        const { data: facultyProfile, error: profileError } = await supabase
          .from('faculty')
          .select('faculty_id, name')
          .eq('email', user.email)
          .limit(1)
          .maybeSingle() // Use maybeSingle for robust fetching
          
        if (profileError) throw profileError
        
        // Use fetched name or fall back to email
        setFacultyName(facultyProfile?.name || user.email) 

        if (!facultyProfile) {
          setSubjects([]);
          return;
        }

        const { data: subjectData, error: subjectsError } = await supabase
          .from('subjects')
          .select('subject_id, subject_name, subject_code')
          .eq('faculty_id', facultyProfile.faculty_id)

        if (subjectsError) throw subjectsError

        setSubjects(subjectData || [])
      } catch (error) {
        alert(error.message)
      } finally {
        setLoading(false)
      }
    }
    fetchSubjects()
  }, [user])

  if (loading) {
    return <div>Loading your subjects...</div>
  }
  
  // Get a clean username by stripping the domain part of the email/name
  const displayName = facultyName.includes('@') ? facultyName.split('@')[0] : facultyName;

  return (
    <div className="dashboard-container">
      
      <h2>Faculty Dashboard</h2>
      {/* Display the clean name (this will be the inserted name) */}
      <p>Welcome, <strong>{displayName}</strong></p> 
      
      <h3>Your Subjects:</h3>
      {subjects.length === 0 ? (
        <p style={{ padding: '20px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          No subjects assigned yet. The subject you selected during registration may not have been linked due to database permissions. 
          Please contact your administrator to assign subjects to your account.
        </p>
      ) : (
        <ul className="subject-list">
          {subjects.map((subject) => (
            <li key={subject.subject_id} className="subject-item">
              <span>{subject.subject_code} - {subject.subject_name}</span>
              <div className="button-group">
                {/* Mark Attendance Button (Primary Action) */}
                <Link to={`/attendance/${subject.subject_id}`}>
                  <button type="submit">Mark Attendance</button>
                </Link>
                {/* Attendance Report Button (Secondary Action) */}
                <Link to={`/report/${subject.subject_id}`}>
                  <button className="secondary">Attendance Report</button>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button className="logout-button" onClick={() => supabase.auth.signOut()}>Log Out</button>
    </div>
  )
}