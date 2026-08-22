import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tinta: '#141418',
        carvao: '#1E1E24',
        papel: '#EDEAE4',
        fox: { DEFAULT: '#E0762F', soft: '#3A2A1C' },
        cinza: '#8B8B95'
      },
      fontFamily: {
        sans: ['ui-rounded', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']
      }
    }
  },
  plugins: []
};
export default config;
