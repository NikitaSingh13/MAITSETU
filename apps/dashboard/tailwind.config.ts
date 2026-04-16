import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          500: '#6366F1', // Electric Indigo
          600: '#4F46E5',
          700: '#4338CA',
          light: '#a5b4fc',
          accent1: '#FF5E3A', // Sunset Orange
          accent2: '#B300FF', // Purple
        },
        surface: {
          900: '#0A0A0A',
          800: '#111111',
          700: '#1F1F1F',
          600: '#2A2A2A',
        }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'sans-serif'],
        display: ['var(--font-outfit)', 'sans-serif'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #6366F1 0%, #B300FF 100%)',
        'mumbai-sunset': 'linear-gradient(to right, #FF5E3A, #B300FF)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}

export default config
