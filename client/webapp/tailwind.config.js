// Raised and recessed surfaces share a light source at the top left.
const surface = '#e9eff7'
const shadow = {
  soft: '8px 8px 18px #bdcadd99, -8px -8px 18px #ffffffed, inset 1px 1px 1px #ffffff80',
  control: '4px 4px 9px #b8c6dbab, -4px -4px 9px #ffffffed, inset 1px 1px 1px #ffffff99',
  pressed: 'inset 3px 3px 7px #b7c5daab, inset -3px -3px 7px #ffffffeb',
  floating: '12px 18px 38px #394a6d38, -4px -4px 15px #ffffff80, inset 1px 1px 1px #ffffffb3',
  accent: '5px 6px 13px #5656cb42, -4px -4px 10px #ffffffde, inset 1px 1px 2px #ffffff70',
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: surface,
        surface,
        'on-surface': '#22304e',
        'surface-variant': '#dce5f2',
        'on-surface-variant': '#556581',
        outline: '#8292ac',
        'outline-variant': '#b7c6db',
        primary: {
          DEFAULT: '#504dc9',
          50: '#f1f2ff',
          100: '#e2e6ff',
          200: '#cbd1ff',
          300: '#a9b0ff',
          400: '#8990fc',
          500: '#6c6df0',
          600: '#5756dc',
          700: '#4846bf',
          800: '#3c3999',
          900: '#302e79',
        },
        'on-primary': '#ffffff',
        'primary-container': '#dfe4ff',
        'on-primary-container': '#423eb1',
        'tertiary-container': '#d1f0ee',
        'on-tertiary-container': '#116a66',
        error: '#b42f48',
        'on-error': '#ffffff',
        'error-container': '#ffe3e9',
        'on-error-container': '#8e203c',
      },
      borderRadius: {
        xl: '14px',
        '2xl': '22px',
      },
      boxShadow: {
        ...shadow,
        // Keep the existing inventory, order and product views on the same scale.
        'm3-1': shadow.soft,
        'm3-2': shadow.control,
        'm3-3': shadow.floating,
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
