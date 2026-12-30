import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ThemeName } from '../types'
import { readSetting, writeSetting } from '../utils'

export const themes: Record<ThemeName, string> = {
  eclipse: 'Eclipse', daylight: 'Daylight', nebula: 'Nebula',
}

function initialTheme(): ThemeName {
  const saved = readSetting('thanos-theme')
  if (saved === 'daylight' || saved === 'nebula' || saved === 'eclipse') return saved
  return saved === 'midnight' ? 'nebula' : 'eclipse'
}

type Preferences = {
  theme: ThemeName
  setTheme: (value: ThemeName) => void
  reduce: boolean
  setReduce: (value: boolean) => void
}
const ThemeContext = createContext<Preferences | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(initialTheme)
  const [reduce, setReduce] = useState(() => readSetting('thanos-motion') === 'reduced')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.motion = reduce ? 'reduced' : 'system'
    writeSetting('thanos-theme', theme)
    writeSetting('thanos-motion', reduce ? 'reduced' : 'system')
  }, [theme, reduce])
  return <ThemeContext.Provider value={{ theme, setTheme, reduce, setReduce }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('ThemeProvider is required')
  return value
}
