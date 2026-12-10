/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bridal: {
          navy: {
            50: '#f0f4f8',
            100: '#d9e2ec',
            200: '#bcccdc',
            300: '#9fb3c8',
            400: '#829ab1',
            500: '#627d98',
            600: '#486581',
            700: '#334e68',
            800: '#1b2d50',
            900: '#111e38',
            950: '#0b1325',
          },
          gold: {
            50: '#fcf8ee',
            100: '#f7edd2',
            200: '#eed9a2',
            300: '#e5c26e',
            400: '#d8b24e',
            500: '#c8a23a',
            600: '#a78229',
            700: '#856422',
            800: '#6d4f20',
            900: '#5c411f',
          },
          pearl: {
            50: '#faf8f5',
            100: '#f5f1ea',
            200: '#eae2d4',
            300: '#ded1bd',
            400: '#ccb69a',
          }
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
