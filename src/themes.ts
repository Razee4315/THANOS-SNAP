export type ThemeName = 'cosmic' | 'midnight' | 'void';

export interface Theme {
    name: ThemeName;
    displayName: string;
    description: string;
    colors: {
        background: string;
        foreground: string;
        accent: string;
        accentSecondary: string;
    };
}

export const themes: Record<ThemeName, Theme> = {
    cosmic: {
        name: 'cosmic',
        displayName: 'Cosmic',
        description: 'Deep purple with gold accents',
        colors: {
            background: '#0a0a0f',
            foreground: '#f5f5f7',
            accent: '#d4af37',
            accentSecondary: '#8b5cf6',
        },
    },
    midnight: {
        name: 'midnight',
        displayName: 'Midnight',
        description: 'Dark blue with electric accents',
        colors: {
            background: '#030712',
            foreground: '#f5f5f7',
            accent: '#3b82f6',
            accentSecondary: '#6366f1',
        },
    },
    void: {
        name: 'void',
        displayName: 'Void',
        description: 'True black with crimson power',
        colors: {
            background: '#000000',
            foreground: '#f5f5f7',
            accent: '#ef4444',
            accentSecondary: '#dc2626',
        },
    },
};

export function applyTheme(theme: Theme): void {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme.name);
}
