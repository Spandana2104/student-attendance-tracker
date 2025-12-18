// src/EditAttendancePage.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'
import { useSearchParams } from 'react-router-dom'

export default function EditAttendancePage({ studentUSN, studentName, onBackToReport }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null) // State to track which row is being edited
  const [tempStatus, setTempStatus] = useState('')
  const [tempRemarks, setTempRemarks] = useState('')
  const [searchParams] = useSearchParams()
  const subjectId = searchParams.get('subjectId') // Get subjectId from URL query params
  const [subjectName, setSubjectName] = useState('') // Store subject name for display
  const [actualStudentName, setActualStudentName] = useState(studentName || '') // Store actual student name from DB

  useEffect(() => {
    if (studentUSN) { // Ensure USN exists before fetching
      fetchHistory();
    } else {
      setLoading(false);
      alert("Error: Student USN not provided for editing.");
    }
  }, [studentUSN])

  const fetchHistory = async () => {
    try {
      setLoading(true);
      // 1. Get the actual student_id and name from USN
      const { data: studentData, error: studentError } = await supabase
          .from('student')
          .select('student_id, name')
          .eq('usn', studentUSN)
          .maybeSingle(); // FIX: Use maybeSingle() for robustness
          
      if (studentError) throw studentError;
      
      // Handle the case where the USN is not found (returns null data)
      if (!studentData) {
          throw new Error("Student USN not found in database.");
      }
      
      // Set the actual student name
      if (studentData.name) {
        setActualStudentName(studentData.name);
      }
      
      // 2. If subjectId is provided, get the subject name and code
      let filterSubjectCode = null;
      if (subjectId) {
        const { data: subjectData, error: subjectError } = await supabase
          .from('subjects')
          .select('subject_name, subject_code')
          .eq('subject_id', subjectId)
          .maybeSingle();
        
        if (!subjectError && subjectData) {
          setSubjectName(subjectData.subject_name);
          filterSubjectCode = subjectData.subject_code;
        }
      }
      
      // 3. Call the secure SQL function to get the history
      const { data: historyData, error: historyError } = await supabase.rpc('get_student_session_history', {
        p_student_id: studentData.student_id
      });

      if (historyError) throw historyError;
      
      // 4. Filter by subject_code if provided
      let filteredData = historyData || [];
      if (filterSubjectCode) {
        console.log('Filtering by subject_code:', filterSubjectCode);
        console.log('Before filter:', filteredData.map(r => r.subject_code));
        filteredData = filteredData.filter(record => record.subject_code === filterSubjectCode);
        console.log('After filter:', filteredData.map(r => r.subject_code));
      }
      
      setHistory(filteredData);

    } catch (error) {
      alert("Error fetching history: " + error.message);
    } finally {
      setLoading(false);
    }
  }

  const handleEdit = (record) => {
    setEditingId(record.attendance_id);
    setTempStatus(record.status);
    setTempRemarks(record.remarks);
  };

  const handleSave = async (attendance_id) => {
    try {
      setLoading(true);
      
      // Call the secure SQL function to perform the UPDATE
      const { error } = await supabase.rpc('update_attendance_status', {
        p_attendance_id: attendance_id,
        p_new_status: tempStatus,
        p_new_remarks: tempRemarks
      });
      
      if (error) throw error;

      alert('Attendance updated successfully!');
      
      // Reset state and re-fetch data
      setEditingId(null);
      await fetchHistory(); 

    } catch (error) {
      alert('Error saving update: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading history for {actualStudentName || studentUSN}...</div>;
  if (!studentUSN) return <div>Error: No student selected.</div>;

  return (
    <div className="report-container">
      <button type="button" onClick={onBackToReport}>&larr; Back to Report</button>
      <h2>Editing Log for {actualStudentName} ({studentUSN})</h2>
      
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Subject</th>
            <th>Topic</th>
            <th>Status</th>
            <th>Remarks</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {history.map((record) => (
            <tr key={record.attendance_id}>
              <td>{new Date(record.session_date).toLocaleDateString()}</td>
              <td>{record.subject_code}</td>
              <td>{record.topic_covered}</td>
              <td>
                {editingId === record.attendance_id ? (
                  <select value={tempStatus} onChange={(e) => setTempStatus(e.target.value)}>
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="Late">Late</option>
                  </select>
                ) : (
                  record.status
                )}
              </td>
              <td>
                {editingId === record.attendance_id ? (
                  <input type="text" value={tempRemarks} onChange={(e) => setTempRemarks(e.target.value)} />
                ) : (
                  record.remarks
                )}
              </td>
              <td>
                {editingId === record.attendance_id ? (
                  <button className="small-button" onClick={() => handleSave(record.attendance_id)}>Save</button>
                ) : (
                  <button className="secondary small-button" onClick={() => handleEdit(record)}>Edit</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}