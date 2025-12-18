// src/HomePage.jsx
import { Link } from 'react-router-dom';
import ThemeToggleButton from './ThemeToggleButton.jsx';
import { useTheme } from './useTheme.js';

const PROJECT_TITLE = "Student Attendance Tracker";

export default function HomePage() {
  const [theme, setTheme] = useTheme();

  return (
    <div className="home-page-wrapper">
      {/* Navigation Header */}
      <nav className="home-nav">
        <Link to="/" className="nav-brand">
          📚 Attendance System
        </Link>
        <div className="nav-center">
          <Link to="/auth/faculty" className="nav-link-simple">Faculty Login</Link>
          <Link to="/auth/student" className="nav-link-simple">Student Login</Link>
        </div>
        <div className="nav-right">
          <ThemeToggleButton theme={theme} setTheme={setTheme} />
        </div>
      </nav>

      <div className="home-container">
        
        {/* Header Section */}
        <div className="home-header">
          <div className="home-icon">📚</div>
          <h1 className="home-title">{PROJECT_TITLE}</h1>
          <p className="home-subtitle">
            Streamline attendance tracking and management for educational institutions
          </p>
        </div>

        {/* Features Section */}
        <div className="home-features">
          <div className="feature-item">
            <span className="feature-icon">✓</span>
            <span>Real-time Attendance Tracking</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">✓</span>
            <span>Automated Reports & Analytics</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">✓</span>
            <span>Secure Role-Based Access</span>
          </div>
        </div>

        {/* Action Cards Section */}
        <div className="home-cards">
          
          {/* Faculty Card */}
          <div className="access-card faculty-card">
            <div className="card-icon">👨‍🏫</div>
            <h2 className="card-title">Faculty Portal</h2>
            <p className="card-description">
              Mark attendance, generate reports, and manage student records efficiently
            </p>
            <ul className="card-features">
              <li>Mark daily attendance</li>
              <li>View subject-wise reports</li>
              <li>Edit attendance records</li>
            </ul>
            <Link to="/auth/faculty" className="card-button primary-button">
              Faculty Login →
            </Link>
          </div>

          {/* Student Card */}
          <div className="access-card student-card">
            <div className="card-icon">👨‍🎓</div>
            <h2 className="card-title">Student Portal</h2>
            <p className="card-description">
              View your attendance records, track your progress, and stay informed
            </p>
            <ul className="card-features">
              <li>View attendance summary</li>
              <li>Track subject-wise percentage</li>
              <li>Monitor academic progress</li>
            </ul>
            <Link to="/auth/student" className="card-button secondary-button">
              Student Login →
            </Link>
          </div>

        </div>

        {/* Footer */}
        <div className="home-footer">
          <p>Secure • Reliable • User-Friendly</p>
        </div>

      </div>
    </div>
  );
}