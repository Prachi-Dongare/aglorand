/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.08)',
      },
      colors: {
        surface: '#f8fafc',
        surfaceDark: '#111827',
        accent: '#2563eb',
        accentDark: '#38bdf8',
        card: '#ffffff',
        cardDark: '#1f2937',
        border: '#e2e8f0',
        borderDark: '#374151',
      },
    },
  },
  plugins: [],
};
