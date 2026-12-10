const c = (n) => `rgb(var(--c-${n}) / <alpha-value>)`;
const names = ['primary','on-primary','primary-hover','primary-subtle','on-primary-subtle','link','surface','on-surface','surface-card','on-surface-card','surface-muted','on-surface-muted','text-secondary','text-muted','border','border-strong','success','success-subtle','on-success-subtle','warning','warning-subtle','on-warning-subtle','error','on-error','error-subtle','on-error-subtle','info','info-subtle','on-info-subtle'];

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((n) => [n, c(n)])),
      borderRadius: { sm: '6px', DEFAULT: '8px', md: '10px', lg: '12px', full: '9999px' },
      spacing: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px', '2xl': '48px' },
      boxShadow: { xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)' },
      fontFamily: {
        display: ['Inter', 'sans-serif'], headline: ['Inter', 'sans-serif'], title: ['Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'], label: ['Inter', 'sans-serif'], mono: ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['30px', { lineHeight: '36px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'headline-lg': ['24px', { lineHeight: '32px', letterSpacing: '-0.4px', fontWeight: '600' }],
        'headline-md': ['18px', { lineHeight: '24px', letterSpacing: '-0.2px', fontWeight: '600' }],
        'title-sm': ['15px', { lineHeight: '20px', letterSpacing: '-0.1px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '18px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', fontWeight: '500' }],
        'label-md': ['13px', { lineHeight: '18px', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.1px', fontWeight: '500' }],
        'mono-sm': ['12px', { lineHeight: '16px', fontWeight: '500' }],
      },
      transitionDuration: { 'state-change': '120ms', 'surface-enter': '180ms' },
    },
  },
  plugins: [],
};
