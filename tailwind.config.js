/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Kept readable at the smaller root size set in index.css.
      fontSize: { xs: ['0.8rem', '1.1rem'], sm: ['0.9rem', '1.3rem'] },
      colors: {
        hike: '#00acff',
        'on-brand': 'var(--on-brand)',
        accent: 'var(--accent)',
        surface: 'var(--surface)',
        canvas: 'var(--canvas)',
        soft: 'var(--soft)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        line: 'var(--line)',
        link: 'var(--link)',
        danger: 'var(--danger)',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        spring: 'var(--spring)',
      },
      boxShadow: { lift: 'var(--lift)', card: 'var(--card)' },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
