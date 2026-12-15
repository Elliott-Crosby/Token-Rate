'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'
type Preference = Theme | 'system'

const ThemeContext = createContext<{
  theme: Theme
  toggle: () => void
  preference: Preference
  setPreference: (value: Preference) => void
} | null>(null)

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [preference, setStoredPreference] = useState<Preference>('system')

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function sync() {
      let stored: string | null = null
      try { stored = localStorage.getItem('theme') } catch {}
      const value = stored === 'dark' || stored === 'light' ? stored : 'system'
      const current = value === 'system' ? (media.matches ? 'dark' : 'light') : value
      setStoredPreference(value)
      setTheme(current)
      document.documentElement.classList.toggle('dark', current === 'dark')
    }
    const frame = window.requestAnimationFrame(sync)
    media.addEventListener('change', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.cancelAnimationFrame(frame)
      media.removeEventListener('change', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  function setPreference(value: Preference) {
    const next = value === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : value
    try {
      if (value === 'system') localStorage.removeItem('theme')
      else localStorage.setItem('theme', value)
    } catch {}
    setStoredPreference(value)
    setTheme(next)
    document.documentElement.classList.toggle('dark', next === 'dark')
  }

  return (
    <ThemeContext.Provider value={{ theme, preference, setPreference, toggle: () => setPreference(theme === 'light' ? 'dark' : 'light') }}>
      {children}
    </ThemeContext.Provider>
  )
}
