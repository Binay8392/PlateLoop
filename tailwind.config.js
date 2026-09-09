/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gray: {
          850: '#161e2e',
          950: '#0b0f17',
        },
        emerald: {
          950: '#022c22',
        },
      },
    },
  },
  plugins: [],
};
