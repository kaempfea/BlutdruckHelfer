/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,js}', './build.mjs'],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: '#FAF9F6', 100: '#F3F1EB', 200: '#E9E5DC' },
        navy: { DEFAULT: '#1E3A5F', 50: '#EEF2F7', 100: '#DCE5EF', 700: '#1E3A5F', 900: '#132740' },
        sage: { DEFAULT: '#4A7C59', 50: '#EFF5F0', 100: '#DCEADF', 700: '#3B6347', 800: '#2F4F39' },
        coral: { DEFAULT: '#C84B31', 50: '#FBEFEC', 100: '#F6DAD3', 700: '#A63B25' },
        ink: { DEFAULT: '#22303F', soft: '#4A5664' },
        amber: { 50: '#FFF8E6', 600: '#8A5A00', 700: '#6E4700' },
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'Cambria', 'serif'],
      },
      maxWidth: { prose: '68ch' },
      boxShadow: {
        soft: '0 1px 2px rgba(30,58,95,.05), 0 8px 24px -12px rgba(30,58,95,.18)',
        lift: '0 2px 4px rgba(30,58,95,.06), 0 18px 40px -18px rgba(30,58,95,.28)',
      },
    },
  },
  plugins: [],
};
