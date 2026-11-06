/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Teknaf', 'system-ui', '-apple-system', 'sans-serif'],
        teknaf: ['Teknaf', 'sans-serif'],
      },
      colors: {
        // Palet Warna Spesifik Husky 7 (Berdasarkan Gambar Palet):
        husky: {
          950: '#051F20', // Darkest deep pine
          900: '#0B2B26', // Deep forest green
          800: '#163832', // Rich spruce green
          700: '#235347', // Forest green / primary interactive
          300: '#8EB69B', // Soft sage green
          100: '#DAF1DE', // Pale mint
          50: '#F5FAF6',  // Ultra light mint tint for page bg
        }
      }
    },
  },
  plugins: [],
}
