// src/useTheme.js
import { useState, useEffect } from 'react'

export function useTheme() {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'system')

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const doc = document.documentElement // This is the <html> tag

    function applyTheme() {
      if (theme === 'system') {
        // Clear manual classes
        doc.classList.remove('light', 'dark')
        // This will let the @media query in the CSS take over
      } else if (theme === 'dark') {
        doc.classList.add('dark')
        doc.classList.remove('light')
      } else { // light
        doc.classList.add('light')
        doc.classList.remove('dark')
      }
    }

    applyTheme()
    localStorage.setItem('theme', theme) // Save user's choice

    // Listen for system changes (if in 'system' mode)
    mediaQuery.addEventListener('change', applyTheme)
    return () => mediaQuery.removeEventListener('change', applyTheme)
  }, [theme])

  return [theme, setTheme]
}