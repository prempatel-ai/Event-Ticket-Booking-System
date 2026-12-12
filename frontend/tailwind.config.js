import { tokens } from './src/design/tokens.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: tokens.colors,
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      fontSize: tokens.fontSize,
      fontWeight: tokens.fontWeight,
      letterSpacing: tokens.letterSpacing,
      borderRadius: tokens.borderRadius,
      boxShadow: tokens.boxShadow,
      spacing: tokens.spacing,
    },
  },
  plugins: [],
};
