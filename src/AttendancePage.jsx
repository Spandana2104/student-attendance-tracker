// src/AttendancePage.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'

export default function AttendancePage({ subjectId, subjectName, onBack }) {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [topic, setTopic] = useState('')
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]) // Add date state
  const [sessionTimeFrom, setSessionTimeFrom] = useState(new Date().toTimeString().split(' ')[0].slice(0, 5)) // From time
  const [sessionTimeTo, setSessionTimeTo] = useState('') // To time
  
  // This state will now hold status AND remarks
  const [attendance, setAttendance] = useState({})

  useEffect(() => {
    async function fetchEnrolledStudents() {
      setLoading(true)
      const { data, error } = await supabase
        .from('enrollment')
        .select(`
          enrollment_id,
          student ( student_id, name, usn )
        `)
        .eq('subject_id', subjectId)

      if (error) {
        alert("Error fetching students: " + error.message)
      } else {
        setStudents(data)
        // Initialize state for each student
        const initialState = {}
        data.forEach(item => {
          initialState[item.enrollment_id] = {
            status: 'Present',
            remarks: '', // Add an empty remarks field
            student_id: item.student.student_id
          }
        })
        setAttendance(initialState)
      }
      setLoading(false)
    }
    fetchEnrolledStudents()
  }, [subjectId])

  // NEW: This function now handles changes for ANY field (status or remarks)
  function handleAttendanceChange(enrollment_id, field, value) {
    setAttendance(prev => ({
      ...prev,
      [enrollment_id]: {
        ...prev[enrollment_id],
        [field]: value // Dynamically update 'status' or 'remarks'
      }
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!topic) {
      alert('Please enter a topic for the session.')
      return
    }
    if (!sessionDate) {
      alert('Please select a date for the session.')
      return
    }

    try {
      // Step A: Create session with proper error handling
      const { data: session, error: sessionError } = await supabase
        .from('class_sessions')
        .insert({
          subject_id: subjectId,
          session_date: sessionDate, // Use selected date instead of current date
          topic_covered: topic
        })
        .select()
        .single()
      
      if (sessionError) {
        console.error('Session creation error:', sessionError)
        throw new Error(`Failed to create session: ${sessionError.message || sessionError.details || 'Unknown error'}`)
      }
      
      if (!session || !session.session_id) {
        throw new Error('Session was not created properly. Please try again.')
      }

      // Step B: Create the list of attendance records with validation
      const attendanceRecords = Object.keys(attendance).map(enroll_id => {
        const record = attendance[enroll_id]
        // Validate required fields
        if (!record.student_id) {
          throw new Error(`Missing student_id for enrollment ${enroll_id}`)
        }
        if (!session.session_id) {
          throw new Error('Session ID is missing')
        }
        return {
          enrollment_id: enroll_id,
          session_id: session.session_id,
          student_id: record.student_id,
          status: record.status || 'Present', // Default to 'Present' if missing
          remarks: record.remarks || null // Ensure remarks is null if empty
        }
      })
      
      // Validate that we have records to insert
      if (attendanceRecords.length === 0) {
        throw new Error('No attendance records to save. Please ensure students are enrolled.')
      }

      // Step C: Insert records with proper error handling
      const { data: insertedRecords, error: attendanceError } = await supabase
        .from('student_attendance')
        .insert(attendanceRecords)
        .select()
      
      if (attendanceError) {
        console.error('Attendance insert error:', attendanceError)
        console.error('Attempted records:', attendanceRecords)
        throw new Error(`Failed to save attendance: ${attendanceError.message || attendanceError.details || 'Unknown error'}`)
      }
      
      if (!insertedRecords || insertedRecords.length === 0) {
        throw new Error('No attendance records were saved. Please try again.')
      }

      alert('Attendance submitted successfully!')
      onBack() 

    } catch (error) {
      console.error('Full error details:', error)
      alert('Error submitting attendance: ' + (error.message || 'Unknown error occurred'))
    }
  }

  if (loading) return <div>Loading students...</div>

  return (
    <form className="attendance-form" onSubmit={handleSubmit}>
      <button type="button" onClick={onBack}>&larr; Back to Dashboard</button>
      <h2>Mark Attendance: {subjectName}</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <label>Session Date:</label>
          <input 
            type="date" 
            value={sessionDate} 
            onChange={(e) => setSessionDate(e.target.value)} 
            required 
            style={{ width: '100%', padding: '0.5rem', fontSize: '1rem' }}
          />
        </div>
        <div>
          <label>Time From:</label>
          <input 
            type="time" 
            value={sessionTimeFrom} 
            onChange={(e) => setSessionTimeFrom(e.target.value)} 
            required 
            style={{ width: '100%', padding: '0.5rem', fontSize: '1rem' }}
          />
        </div>
        <div>
          <label>Time To:</label>
          <input 
            type="time" 
            value={sessionTimeTo} 
            onChange={(e) => setSessionTimeTo(e.target.value)} 
            required 
            style={{ width: '100%', padding: '0.5rem', fontSize: '1rem' }}
          />
        </div>
      </div>
      
      <label>Today's Topic:</label>
      <input 
        type="text" 
        value={topic} 
        onChange={(e) => setTopic(e.target.value)} 
        required 
      />
      
      <table>
        <thead>
          <tr>
            <th>USN</th>
            <th>Student Name</th>
            <th>Status</th>
            <th>Remarks</th> {/* NEW: Remarks column header */}
          </tr>
        </thead>
        <tbody>
          {students.map((item) => (
            <tr key={item.enrollment_id}>
              <td>{item.student.usn}</td>
              <td>{item.student.name}</td>
              <td>
                <select 
                  value={attendance[item.enrollment_id].status}
                  onChange={(e) => handleAttendanceChange(item.enrollment_id, 'status', e.target.value)}
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Late">Late</option>
                </select>
              </td>
              <td>
                {/* NEW: Remarks text input */}
                <input
                  type="text"
                  value={attendance[item.enrollment_id].remarks}
                  onChange={(e) => handleAttendanceChange(item.enrollment_id, 'remarks', e.target.value)}
                  placeholder="Optional..."
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="submit">Submit Attendance</button>
    </form>
  )
}