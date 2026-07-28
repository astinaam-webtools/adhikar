import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme/colors';

interface BrandMarkProps {
  size?: number;
  color?: string;
}

/**
 * Adhikar shield mark — SVG paths match assets/brand/logo-mark.svg
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 24,
  color = colors.primary,
}) => (
  <Svg width={size} height={size} viewBox="0 0 64 64" fill="none" accessibilityRole="image" accessibilityLabel="অধিকার">
    <Path
      fill={color}
      d="M32 4C24.5 8.5 16 10.5 8 10.5V30c0 16.5 10.2 27.8 24 33.5C45.8 57.8 56 46.5 56 30V10.5C48 10.5 39.5 8.5 32 4Z"
    />
    <Path
      fill={colors.background}
      d="M32 14c-5.2 3-10.8 4.3-16.5 4.3v11.2c0 11.5 7 19.4 16.5 23.5 9.5-4.1 16.5-12 16.5-23.5V18.3C42.8 18.3 37.2 17 32 14Z"
    />
    <Path
      fill={color}
      d="M28.2 38.8 21.5 32.1l3.1-3.1 3.6 3.6 9.7-9.7 3.1 3.1-12.8 12.8Z"
    />
  </Svg>
);
