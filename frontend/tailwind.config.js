/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        crimson: {
          DEFAULT: '#e71b40',
          50: '#fff1f3',
          100: '#ffe4e8',
          200: '#fecdd6',
          300: '#fda4b4',
          400: '#fb718b',
          500: '#f43f5e',
          600: '#e71b40', // Primary Crimson Red
          700: '#be123c',
          800: '#9f1239',
          900: '#881337',
          950: '#4c0519',
        },
        neon: {
          DEFAULT: '#83fd80',
          50: '#f2fef2',
          100: '#e2fce1',
          200: '#c5f9c3',
          300: '#83fd80', // Soft Neon Green Accent
          400: '#52ea4e',
          500: '#28cf24',
          600: '#1baa18',
        },
        offwhite: '#fdfdff',
        // Mapping husky palette ke tema baru Crimson & Neon & Offwhite:
        husky: {
          950: '#141416', // Deep dark slate/charcoal
          900: '#1e1f24',
          800: '#2c2e36',
          700: '#e71b40', // Crimson primary
          600: '#be123c',
          300: '#83fd80', // Soft neon green accent
          100: '#ffe4e8', // Light crimson tint
          50: '#fdfdff',  // Off-white base background
        }
      }
    },
  },
  plugins: [],
}
