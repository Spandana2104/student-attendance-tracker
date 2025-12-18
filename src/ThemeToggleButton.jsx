import React from 'react';

export default function ThemeToggleButton({ theme, setTheme }) {
  return (
    <div className="theme-topright-wrapper">
      <select
        className="theme-toggle-select"
        value={theme}
        onChange={e => setTheme(e.target.value)}
        aria-label="Toggle theme"
      >
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="system">System</option>
      </select>
    </div>
  );
}
