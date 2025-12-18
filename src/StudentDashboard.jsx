// src/StudentDashboard.jsx
import { useState, useEffect } from 'react';
import { supabase } from './supabase.js';

// This component displays attendance summary for students.
// It fetches enrollment data and calculates attendance statistics.
// Works with or without the PostgreSQL RPC function 'get_student_attendance_summary'.

export default function StudentDashboard({ user, onLogout }) {
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentName, setStudentName] = useState('Student');

  useEffect(() => {
    fetchStudentReport();
  }, [user]);

  const fetchStudentReport = async () => {
    try {
      setLoading(true);
      
      // 1. Get Student Profile ID and Name
      const { data: profileData, error: profileError } = await supabase
        .from('student')
        .select('student_id, name')
        .eq('email', user.email)
        .maybeSingle(); 
      
      if (profileError) throw profileError;

      if (!profileData) {
        setStudentName(user.email);
        setReportData([]);
        return;
      }

      setStudentName(profileData.name);
      
      // 2. Get all enrolled subjects for the student
      const { data: enrollmentData, error: enrollmentError } = await supabase
        .from('enrollment')
        .select(`
          enrollment_id,
          subject:subjects (
            subject_id,
            subject_code,
            subject_name
          )
        `)
        .eq('student_id', profileData.student_id);

      if (enrollmentError) throw enrollmentError;

      if (!enrollmentData || enrollmentData.length === 0) {
        setReportData([]);
        return;
      }

      // 3. Try to get attendance summary from RPC function (if it exists)
      let summaryData = [];
      try {
        const { data: rpcData, error: summaryError } = await supabase.rpc('get_student_attendance_summary', {
          p_student_id: profileData.student_id
        });
        
        if (!summaryError && rpcData) {
          summaryData = rpcData;
        }
      } catch (rpcError) {
        console.log('RPC function not available, using manual calculation');
      }

      // 4. If RPC data exists, use it; otherwise build from enrollment
      if (summaryData && summaryData.length > 0) {
        setReportData(summaryData);
      } else {
        // Manually build report for newly enrolled students (no attendance yet)
        const reportPromises = enrollmentData.map(async (enrollment) => {
          if (!enrollment.subject) return null;

          // Count total classes for this subject
          const { count: totalClasses } = await supabase
            .from('class_sessions')
            .select('*', { count: 'exact', head: true })
            .eq('subject_id', enrollment.subject.subject_id);

          // Count attended classes for this student
          const { count: attendedClasses } = await supabase
            .from('student_attendance')
            .select('*', { count: 'exact', head: true })
            .eq('student_id', profileData.student_id)
            .eq('enrollment_id', enrollment.enrollment_id)
            .in('status', ['Present', 'Late']);

          return {
            subject_code: enrollment.subject.subject_code,
            subject_name: enrollment.subject.subject_name,
            classes_attended: attendedClasses || 0,
            total_classes: totalClasses || 0
          };
        });

        const manualReport = await Promise.all(reportPromises);
        setReportData(manualReport.filter(item => item !== null));
      }

    } catch (error) {
      alert("Error fetching student report: " + error.message);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  };

  const calculatePercentage = (attended, total) => {
    if (total === 0) return 'N/A';
    const percent = (attended / total) * 100;
    return `${percent.toFixed(1)}%`;
  };

  if (loading) return <div>Loading Student Dashboard...</div>;

  return (
    <div className="dashboard-container">
      
      <h2>Student Dashboard</h2>
      <p>Welcome, <strong>{studentName}</strong></p>
      
      <h3>Your Attendance Summary:</h3>

      {reportData.length === 0 ? (
        <p>No attendance data available yet. You will see your attendance summary once classes begin and faculty marks attendance.</p>
      ) : (
        <table className="student-report-table">
          <thead>
            <tr>
              <th>Subject Code</th>
              <th>Subject Name</th>
              <th>Attended</th>
              <th>Total Classes</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody>
            {reportData.map((record, index) => {
              const percentage = calculatePercentage(record.classes_attended, record.total_classes);
              
              return (
                <tr key={index}>
                  <td>{record.subject_code}</td>
                  <td>{record.subject_name}</td>
                  <td>{record.classes_attended}</td>
                  <td>{record.total_classes}</td>
                  <td>
                    <span style={{ fontWeight: 700, color: percentage.startsWith('N') || parseFloat(percentage) < 75 ? 'var(--color-danger-text)' : 'var(--color-primary)' }}>
                      {percentage}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <button className="logout-button" onClick={onLogout}>Log Out</button>
    </div>
  );
}