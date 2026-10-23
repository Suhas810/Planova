/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Forest green primary branding (replacing generic violet)
        brand: {
          50: '#f2f6f4',
          100: '#e1ebe4',
          200: '#c5d7cb',
          300: '#9fbeab',
          400: '#739f84',
          500: '#518063',
          600: '#3d674e', // Primary forest green accent
          700: '#32533f',
          800: '#294234',
          900: '#22372c',
          950: '#101e17',
        },
        // Muted sage complementary palette
        sage: {
          50: '#f7f9f7',
          100: '#ecf1ed',
          200: '#dbe4dc',
          300: '#bed0c1',
          400: '#9bb5a0',
          500: '#79987f',
          600: '#5d7a63',
          700: '#4a614f',
          800: '#3e4e41',
          900: '#354238',
        },
        // Refined charcoal editorial typography (replaces bright blue navy)
        navy: {
          50: '#f8f8f9',
          100: '#f1f1f3',
          200: '#e3e4e7',
          300: '#cacdd3',
          400: '#9ba0ab',
          500: '#717683',
          600: '#525763',
          700: '#3c404a',
          800: '#282b32',
          900: '#1b1d22', // Deep charcoal primary text
          950: '#111317',
        },
        // Warm ivory & cream surfaces
        surface: {
          base: '#fbf9f5', // Warm ivory background
          card: '#ffffff',
          subtle: '#f4f0e8', // Soft warm cream
          border: '#e8e3d8', // Restrained warm border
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
