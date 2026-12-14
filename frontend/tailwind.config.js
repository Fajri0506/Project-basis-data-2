/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Remap emerald -> Official Politeknik Negeri Lampung Royal Blue (#0054A6)
        emerald: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#3898ff',
          500: '#0a6ed1',
          600: '#0054a6',
          700: '#004285',
          800: '#00356b',
          900: '#002855',
          950: '#061a3a',
        },
        // Remap teal -> Polinela Cobalt & Sky accent
        teal: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0284c7',
          600: '#0369a1',
          700: '#075985',
          800: '#0c4a6e',
          900: '#082f49',
        },
        polinela: {
          blue: '#0054A6',
          navy: '#071B3B',
          gold: '#F5B301',
          goldLight: '#FDE68A',
          green: '#0D5C3B',
        },
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          400: '#3898ff',
          500: '#0a6ed1',
          600: '#0054a6',
          700: '#004285',
          800: '#00356b',
          900: '#002855',
        },
        navy: {
          50: '#f1f5f9',
          700: '#1e3a5f',
          800: '#0f2952',
          900: '#0a1e3f',
          950: '#071630',
        },
      },
    },
  },
  plugins: [],
};
