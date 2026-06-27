/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#111111',
          800: '#1d1d1d',
          700: '#2b2b2b',
          600: '#4a4a4a',
          500: '#6e6e6e',
          400: '#9a9a9a',
          300: '#c4c4c4',
          200: '#dcd9d2',
          100: '#eceae3',
        },
        paper: {
          0: '#ffffff',
          50: '#faf9f5',
          100: '#f4f2ea',
          200: '#ece9df',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        'serif-text': ['"EB Garamond"', 'Georgia', 'serif'],
        sans: ['"Archivo"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        none: '0px',
        sm: '2px',
        DEFAULT: '0px',
        md: '2px',
        lg: '2px',
        xl: '2px',
        '2xl': '2px',
        full: '9999px',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(17,17,17,.05)',
        sm: '0 1px 3px rgba(17,17,17,.07),0 1px 1px rgba(17,17,17,.04)',
        md: '0 4px 14px rgba(17,17,17,.08)',
        lg: '0 14px 38px rgba(17,17,17,.12)',
        DEFAULT: '0 1px 3px rgba(17,17,17,.07)',
      },
      transitionTimingFunction: {
        'ease-out-expo': 'cubic-bezier(0.16,1,0.3,1)',
      },
    },
  },
  plugins: [],
}
