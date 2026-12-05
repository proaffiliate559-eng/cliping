// KiranaKhata look: a shop's bahi-khata. Paper, ballpoint-blue ink for actions,
// red ink for udhar and "khatam", hairline rules instead of floating cards.
const paper = '#F6F1E6';
const card = '#FFFCF5';
const ink = '#1E1B16';
const ink2 = '#6A604F';
const line = '#E2D8C3';
const pen = '#1F3A68';
const red = '#A3231C';
const green = '#2F6B3E';
const amber = '#8A5300';

module.exports = {
  content: ["./www/index.html", "./www/app.js", "./www/cloud.js", "./www/business.js"],
  plugins: [require('@tailwindcss/forms')],
  theme: {
    extend: {
      colors: {
        paper, card, ink, 'ink-2': ink2, line, 'line-strong': '#CDBFA3',
        pen, 'pen-soft': '#E4E9F2', 'pen-dark': '#152a4d',
        red, 'red-soft': '#F6E3DF',
        green, 'green-soft': '#E2EEDF',
        amber, 'amber-soft': '#F6EAD2',
        // Older names still used by a few templates, mapped onto the same palette.
        'light-primary': pen, 'light-on-primary': '#FFFFFF',
        'light-on-surface': ink, 'light-on-surface-variant': ink2,
        'light-surface': paper, 'light-surface-container-lowest': card,
        'light-surface-container-low': '#EFE8D9', 'light-surface-container': '#EAE2D0',
        'light-surface-container-high': '#E3DAC6', 'light-outline-variant': line,
        'light-error': red, 'light-error-container': '#F6E3DF', 'light-on-error-container': red,
        'light-inverse-surface': '#24211C', 'light-inverse-on-surface': '#F6F1E6', 'light-inverse-primary': '#A9BEE3',
        'warning': amber, 'warning-container': '#F6EAD2', 'on-warning-container': amber,
        'success': green, 'on-success': '#FFFFFF', 'success-container': '#E2EEDF', 'on-success-container': green,
      },
      borderRadius: {
        'sm': '4px',
        'DEFAULT': '6px',
        'md': '8px',
        'lg': '10px',
        'xl': '14px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        'section': '28px',
        'page-margin': '16px',
      },
      fontFamily: {
        sans: ['Hind', 'system-ui', 'sans-serif'],
        mono: ['"Fira Code"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'amount-xl': ['40px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'amount-lg': ['26px', { lineHeight: '30px', letterSpacing: '-0.3px', fontWeight: '700' }],
        'h1': ['22px', { lineHeight: '28px', fontWeight: '700' }],
        'h2': ['17px', { lineHeight: '24px', fontWeight: '600' }],
        'base': ['16px', { lineHeight: '24px' }],
        'sm': ['14px', { lineHeight: '20px' }],
        'xs': ['12.5px', { lineHeight: '17px' }],
        'mono-sm': ['12px', { lineHeight: '16px', fontWeight: '500' }],
      },
    },
  },
};
