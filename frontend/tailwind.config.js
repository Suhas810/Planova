/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // High-contrast, WCAG AA compliant semantic surfaces
        surface: {
          DEFAULT: 'rgb(var(--color-surface) / <alpha-value>)',
          base: 'rgb(var(--color-bg) / <alpha-value>)',
          card: 'rgb(var(--color-surface) / <alpha-value>)',
          subtle: 'rgb(var(--color-surface-subtle) / <alpha-value>)',
          elevated: 'rgb(var(--color-surface-elevated) / <alpha-value>)',
          border: 'rgb(var(--color-border) / <alpha-value>)',
          sidebar: 'rgb(var(--color-sidebar) / <alpha-value>)',
          nav: 'rgb(var(--color-nav-selected) / <alpha-value>)',
        },
        // Semantic typography tokens with guaranteed contrast ratios
        content: {
          primary: 'rgb(var(--color-text-primary) / <alpha-value>)',
          secondary: 'rgb(var(--color-text-secondary) / <alpha-value>)',
          muted: 'rgb(var(--color-text-muted) / <alpha-value>)',
        },
        // Forest green primary branding & accents
        brand: {
          50: '#F2F6F3',
          100: '#E1EBE4',
          200: '#C5D7CB',
          300: '#9FBEAB',
          400: '#7FA88A', // #7FA88A Primary accent
          500: '#52946D',
          600: '#315642', // Primary forest green accent in light mode
          700: '#264633', // Accent hover in light mode
          800: '#1F382A',
          900: '#182C21',
          950: '#0F1C15',
          accent: 'rgb(var(--color-accent) / <alpha-value>)',
          hover: 'rgb(var(--color-accent-hover) / <alpha-value>)',
          selected: 'rgb(var(--color-nav-selected) / <alpha-value>)',
        },
        // Muted sage complementary palette
        sage: {
          50: '#F7F9F7',
          100: '#ECF1ED',
          200: '#DBE4DC',
          300: '#BED0C1',
          400: '#9BB5A0',
          500: '#79987F',
          600: '#5D7A63',
          700: '#4A614F',
          800: '#3E4E41',
          900: '#354238',
        },
        // Warm highlight palette
        highlight: {
          warm: 'rgb(var(--color-warm-highlight) / <alpha-value>)',
        },
        // Refined charcoal editorial typography scale matching dark SaaS tokens
        navy: {
          50: '#F2F4EF',  // Dark mode near-white primary (#F2F4EF)
          100: '#E8EAE6',
          200: '#D5D8D2',
          300: '#A7B2A8', // Secondary text (#A7B2A8)
          400: '#828E83', // Muted text (#828E83)
          500: '#686E65', // Light mode muted text
          600: '#555B52', // Light mode secondary text
          700: '#3D433A',
          800: '#2D322A',
          900: '#252820', // Light mode deep charcoal primary
          950: '#101411', // Main dark page background (#101411)
        },
        // Form field token mappings
        input: {
          bg: 'rgb(var(--color-input-bg) / <alpha-value>)',
          text: 'rgb(var(--color-input-text) / <alpha-value>)',
          placeholder: 'rgb(var(--color-input-placeholder) / <alpha-value>)',
          border: 'rgb(var(--color-input-border) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(27, 29, 34, 0.04), 0 1px 2px -1px rgba(27, 29, 34, 0.02)',
        'card-hover': '0 6px 14px -3px rgba(27, 29, 34, 0.07), 0 2px 4px -2px rgba(27, 29, 34, 0.03)',
        'elevated': '0 16px 28px -6px rgba(27, 29, 34, 0.09), 0 4px 10px -2px rgba(27, 29, 34, 0.04)',
      },
      borderRadius: {
        'card': '0.75rem', // 12px
      },
    },
  },
  plugins: [],
}
