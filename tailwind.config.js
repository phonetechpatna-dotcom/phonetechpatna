/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './hooks/**/*.{js,jsx}',
  ],
  theme: {
    // Mobile-first: base = phones, sm = 601px+, lg = 1051px+
    screens: { sm: '601px', lg: '1051px' },
    extend: {
      colors: {
        brand: { DEFAULT: '#e59a00', dark: '#a86800', light: '#f5b21a', soft: '#fff4d9' },
        ink: '#111111',
      },
      fontFamily: { sans: ['Arial', 'Helvetica', 'sans-serif'] },
      maxWidth: { page: '1500px' },
    },
  },
  plugins: [],
};
