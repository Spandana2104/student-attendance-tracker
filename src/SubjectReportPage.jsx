// src/SubjectReportPage.jsx
import { useState, useEffect } from 'react';
import { supabase } from './supabase.js';
import { Link } from 'react-router-dom';

// Assumes the existence of the SQL function:
// supabase.rpc('get_subject_attendance_summary', { p_subject_id: subjectId })

export default function SubjectReportPage({ subjectId, onBack }) { 
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subjectName, setSubjectName] = useState('Loading...');

  useEffect(() => {
    fetchReportData();
  }, [subjectId]);

  const fetchReportData = async () => {
    if (!subjectId) return;

    try {
      setLoading(true);
      
      // 1. Get Subject Name
      const { data: subjectData, error: subjectError } = await supabase
        .from('subjects')
        .select('subject_name')
        .eq('subject_id', subjectId)
        .maybeSingle(); 
      
      if (subjectError) throw subjectError;
      setSubjectName(subjectData?.subject_name || 'Unknown Subject');
      
      // 2. Call the secure SQL function to get the summary report
      const { data: summaryData, error: summaryError } = await supabase.rpc('get_subject_attendance_summary', {
        p_subject_id: subjectId
      });

      if (summaryError) throw summaryError;
      
      setReportData(summaryData || []);

    } catch (error) {
      alert("Error fetching attendance report: " + error.message);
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

  // Function to handle CSV export (for local storage requirement)
  const handleExportCSV = () => {
    if (reportData.length === 0) {
      alert("No data to export.");
      return;
    }

    const headers = ['Student Name', 'USN', 'Classes Attended', 'Total Classes', 'Attendance Percentage'];
    
    const csvRows = reportData.map(record => {
      const percentage = calculatePercentage(record.classes_attended, record.total_classes);
      return [
        `"${record.name}"`, 
        record.usn,
        record.classes_attended,
        record.total_classes,
        `"${percentage}"` 
      ].join(',');
    });

    const csvContent = [
      headers.join(','),
      ...csvRows
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${subjectName}_Attendance_Report.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  // ... (The rest of the component's existing logic) ...

  if (loading) return <div>Generating Attendance Report for {subjectName}...</div>;

  const totalClasses = reportData.length > 0 ? reportData[0].total_classes : 0;
  
  return (
    <div className="report-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <button type="button" onClick={onBack}>&larr; Back to Dashboard</button>
        <button 
          className="secondary" 
          onClick={handleExportCSV} 
          style={{ padding: '0.5em 1em', fontWeight: '500' }}
        >
          ⬇️ Export CSV
        </button>
      </div>

      <h2>Attendance Report: {subjectName}</h2>
      
      <div className="report-summary">
        Total Classes Conducted: <strong>{totalClasses}</strong>
      </div>

      <table>
        <thead>
          <tr>
            <th>Student Name</th>
            <th>USN</th>
            <th>Attended</th>
            <th>Total Classes</th>
            <th>Percentage</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {reportData.map((record) => {
            const percentage = calculatePercentage(record.classes_attended, record.total_classes);
            // Defaulter logic: below 85% or 'N/A'
            const isDefaulter = percentage.startsWith('N') || parseFloat(percentage) < 85; 
            
            return (
              <tr key={record.usn} className={isDefaulter ? 'defaulter-row' : ''}>
                <td>{record.name}</td>
                <td>{record.usn}</td>
                <td>{record.classes_attended}</td>
                <td>{record.total_classes}</td>
                <td>
                  <span style={{ fontWeight: 700, color: isDefaulter ? 'var(--color-danger-text)' : 'var(--color-primary)' }}>
                    {percentage}
                  </span>
                </td>
                <td>
                  <Link to={`/edit/${record.usn}?subjectId=${subjectId}`}>
                    <button className="secondary small-button">Edit Log</button>
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}