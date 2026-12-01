/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        mitis: {
          cream: '#FBF9F3',
          paper: '#FDFBF6',
          beige: '#EFE9DC',
          forest: '#1C3125',
          hero: '#384F43',
          primary: '#3D5A45',
          primaryHover: '#2F4A38',
          sage: '#7FA383',
          sageSoft: '#D9E3DA',
          successBg: '#E4F2E4',
          success: '#2F6B3F',
          errorBg: '#FBE4E1',
          error: '#9A4A3A',
          errorBorder: '#F0CFC9',
          warningBg: '#FBF1DC',
          warning: '#B8791A',
          ink: '#243C2C',
          secondary: '#5E6B60',
          tertiary: '#8A938B',
          border: '#E7E1D3',
          night: '#0C1A12',
          nightSurface: '#14261B',
          nightSurface2: '#1B3326',
          nightText: '#F2EFE6'
        }
      },
      fontFamily: {
        title: ['Newsreader', 'Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace']
      },
      borderRadius: {
        mitis: '20px'
      },
      boxShadow: {
        mitis: '0 8px 30px rgba(28,49,37,0.08)'
      }
    }
  },
  plugins: []
};
