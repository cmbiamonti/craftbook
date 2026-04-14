/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/renderer/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // ← usa classe 'dark' sul <html>
  theme: {
    extend: {
      colors: {
        craft: {
          50:  '#fdf8f3',
          100: '#f7ead8',
          200: '#edd4ad',
          300: '#e0b882',
          400: '#d4975a',
          500: '#c97d3a',
          600: '#b8652a',
          700: '#9a4f22',
          800: '#7d3e1e',
          900: '#5c2d15',
          950: '#3b1a0a',
        },
      },
      fontFamily: {
        sans:  ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}