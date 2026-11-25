import type { Config } from 'tailwindcss';
import { colors, typography, shadows, radii } from '@experience-platform/design-system';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors,
      fontFamily: typography.fontFamily,
      boxShadow: shadows,
      borderRadius: radii,
    },
  },
  plugins: [],
};

export default config;
