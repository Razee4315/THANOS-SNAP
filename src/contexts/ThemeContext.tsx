import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Theme, ThemeName, themes, applyTheme } from '../themes';

interface ThemeContextType {
    currentTheme: Theme;
    themeName: ThemeName;
    setTheme: (themeName: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [themeName, setThemeName] = useState<ThemeName>(() => {
        // Load from localStorage
        const saved = localStorage.getItem('thanos-theme');
        // Check if saved theme is valid, otherwise default to 'cosmic'
        if (saved && (saved === 'cosmic' || saved === 'midnight' || saved === 'void')) {
            return saved as ThemeName;
        }
        return 'cosmic';
    });

    const currentTheme = themes[themeName];

    useEffect(() => {
        applyTheme(currentTheme);
        localStorage.setItem('thanos-theme', themeName);
    }, [currentTheme, themeName]);

    const setTheme = (newThemeName: ThemeName) => {
        setThemeName(newThemeName);
    };

    return (
        <ThemeContext.Provider value={{ currentTheme, themeName, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within ThemeProvider');
    }
    return context;
}
