import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Primary brand — crimson #8B1A1A
        brand: {
          50:  '#FFF0F0',
          100: '#FFD9D9',
          200: '#F9ABAB',
          300: '#F07070',
          400: '#E04040',
          500: '#B52020',
          600: '#8B1A1A',
          700: '#731515',
          800: '#5A1010',
          900: '#3F0A0A',
        },
        // Accent — bright red #E63C2F
        accent: {
          50:  '#FFF1F0',
          100: '#FFD4D1',
          200: '#FFA9A3',
          300: '#FF7168',
          400: '#F05048',
          500: '#E63C2F',
          600: '#CC3327',
          700: '#AA2820',
          800: '#871F19',
          900: '#601510',
        },
      },
    },
  },
  plugins: [],
}

export default config
