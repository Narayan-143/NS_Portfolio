/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        chocolate: {
          DEFAULT: '#4E342E',
          50: '#F5ECE9',
          100: '#EBD7D1',
          200: '#D5AEA3',
          300: '#BE8574',
          400: '#8A5B50',
          500: '#4E342E',
          600: '#3D2823',
          700: '#2F1E1A',
          800: '#231612',
          900: '#1A100D',
          950: '#120A08',
        },
        cream: {
          DEFAULT: '#F8F4E7',
          50: '#FFFFFF',
          100: '#FDFCF7',
          200: '#F8F4E7',
          300: '#EFE7CC',
          400: '#E3D7AE',
          500: '#D5C48E',
          600: '#BDB375',
          700: '#948B57',
          800: '#6E663D',
          900: '#474226',
        },
        burnt: {
          DEFAULT: '#CC5500',
          50: '#FFF3EB',
          100: '#FFE5D6',
          200: '#FFC8AC',
          300: '#FFA77E',
          400: '#F27633',
          500: '#CC5500',
          600: '#B04700',
          700: '#8F3800',
          800: '#6E2900',
          900: '#4D1B00',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'JetBrains Mono', 'monospace'],
      },
      backgroundImage: {
        'hero-gradient': 'radial-gradient(ellipse at 80% 20%, rgba(204, 85, 0, 0.15), transparent 50%), radial-gradient(ellipse at 20% 80%, rgba(78, 52, 46, 0.25), transparent 50%)',
        'grid-pattern': 'linear-gradient(to right, rgba(248, 244, 231, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(248, 244, 231, 0.04) 1px, transparent 1px)',
        'grid-pattern-cream': 'linear-gradient(to right, rgba(78, 52, 46, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(78, 52, 46, 0.06) 1px, transparent 1px)',
      },
      animation: {
        'float-slow': 'float 6s ease-in-out infinite',
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '0.8', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.03)' },
        }
      }
    },
  },
  plugins: [],
}
