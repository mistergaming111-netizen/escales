/** Couleurs pilotées par des variables CSS : chaque carte murale de la boutique les redéfinit. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sea: { DEFAULT: v('sea'), deep: v('sea-deep'), light: v('sea-light') },
        ink: { DEFAULT: v('ink'), 2: v('ink-2'), 3: v('ink-3') },
        paper: { DEFAULT: v('paper'), 2: v('paper-2'), 3: v('paper-3') },
        stamp: v('stamp'),
        sun: v('sun'),
        ok: '#1f8a4c',
        ko: '#c8321f',
      },
      fontFamily: {
        head: ['"Barlow Condensed"', 'sans-serif'],
        sans: ['Barlow', 'system-ui', 'sans-serif'],
        gauge: ['"B612 Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
