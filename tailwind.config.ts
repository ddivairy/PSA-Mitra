import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: '#0B2238',
        steel: '#5C80B6',
        coral: '#E85D75',
        bg: '#F8FAFC',
        surface: '#FFFFFF',
        ink: '#0F172A',
        muted: '#64748B',
        line: '#e8eef5',
        // Public site colors (token-aligned with styles/globals.css .public-site)
        'public-navy': 'var(--public-navy)',
        'public-navy-deep': 'var(--public-navy-deep)',
        'public-blue': 'var(--public-blue)',
        'public-blue-soft': 'var(--public-blue-soft)',
        'public-ink': 'var(--public-ink)',
        'public-muted': 'var(--public-muted)',
        'public-paper': 'var(--public-paper)',
        'public-surface': 'var(--public-surface)',
        'public-surface-alt': 'var(--public-surface-alt)',
        'public-line': 'var(--public-line)',
        'public-line-strong': 'var(--public-line-strong)',
        'public-focus': 'var(--public-focus)',
        'public-success': 'var(--public-success)',
        'public-warning': 'var(--public-warning)',
        'public-danger': 'var(--public-danger)',
      },
      borderRadius: {
        'public-sm': 'var(--public-radius-sm)',
        'public-md': 'var(--public-radius-md)',
        'public-lg': 'var(--public-radius-lg)',
        'public-xl': 'var(--public-radius-xl)',
        'public-pill': 'var(--public-radius-pill)',
      },
      boxShadow: {
        'public-sm': 'var(--public-shadow-sm)',
        'public-md': 'var(--public-shadow-md)',
        'public-lg': 'var(--public-shadow-lg)',
      },
      transitionDuration: {
        'public-fast': 'var(--public-duration-fast)',
        'public-base': 'var(--public-duration-base)',
        'public-slow': 'var(--public-duration-slow)',
      },
      fontFamily: {
        sans: ['Karla', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['Montserrat', 'Arial', 'sans-serif'],
        heading: ['Montserrat', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
