/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0b0d13',
        panel: '#13161f',
        card: '#1a1e2a',
        cardHover: '#222737',
        borderSubtle: '#262c3d',
        accent: '#f43f5e',
        accentHover: '#e11d48',
        gold: '#f59e0b',
        tierS: '#ff4757',
        tierA: '#ffa502',
        tierB: '#3742fa',
        tierC: '#747d8c'
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
