/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        paper: { DEFAULT: '#F4F5F3', dark: '#0F161B' },
        surface: { DEFAULT: '#FFFFFF', dark: '#17222A' },
        rule: { DEFAULT: '#D5DBD7', dark: '#2A3945' },
        ink: {
          DEFAULT: '#14212B',
          muted: '#475864',
          dark: '#EDF2F4',
          darkMuted: '#9FB0BC',
        },
        route: { DEFAULT: '#0F5C5C', hover: '#0B4646', dark: '#1D8A8A' },
        signal: { DEFAULT: '#B83227', soft: '#FCECEB', dark: '#F2746B' },
      },
    },
  },
  plugins: [],
};