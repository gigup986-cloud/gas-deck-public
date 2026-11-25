/**
 * "Cooking gas cylinder" illustration — exact vector geometry from the Figma
 * node (70 × 82.6): valve, carry handle, gradient body, safety label with a
 * flame glyph, foot ring.
 */
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

export function GasCylinder({ width = 70 }: { width?: number }) {
  const { colors } = useTheme();
  const height = (width * 82.6) / 70;
  // Keep the illustration's own dark navy in both themes so it reads as an object.
  const dark = '#322044';

  return (
    <Svg width={width} height={height} viewBox="0 0 70 82.6">
      <Defs>
        <LinearGradient id="cylinderBody" x1="0" y1="18.9" x2="0" y2="73.5" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.gradientCylinder[0]} />
          <Stop offset="1" stopColor={colors.gradientCylinder[1]} />
        </LinearGradient>
      </Defs>
      <Rect x={15.4} y={71.4} width={39.2} height={7} rx={3} fill={dark} />
      <Rect x={8.4} y={18.9} width={53.2} height={54.6} rx={15.4} fill="url(#cylinderBody)" />
      <Rect x={20.3} y={38.5} width={29.4} height={17.5} rx={7} fill="#FFE8DB" />
      <Path
        d="M37.3337 46.0105C36.1669 45.1841 35.389 44.1098 35.0001 42.7875C34.0277 43.4486 33.5416 44.1098 33.5416 44.7709C33.5416 45.7626 34.4167 46.2585 34.4167 47.2502C34.4167 47.5789 34.263 47.8943 33.9895 48.1267C33.716 48.3592 33.345 48.4898 32.9582 48.4898C32.5713 48.4898 32.2004 48.3592 31.9268 48.1267C31.6533 47.8943 31.4997 47.5789 31.4997 47.2502C31.121 47.6793 30.9163 48.2013 30.9163 48.7377C30.9163 49.6583 31.3465 50.5412 32.1124 51.1921C32.8782 51.843 33.917 52.2087 35.0001 52.2087C36.0832 52.2087 37.1219 51.843 37.8877 51.1921C38.6536 50.5412 39.0839 49.6583 39.0839 48.7377C39.0839 47.746 38.5005 46.837 37.3337 46.0105Z"
        stroke="#633DA6"
        strokeLinecap="round"
        fill="none"
      />
      <Rect x={22.1} y={8.1} width={25.8} height={11.1} rx={4.5} stroke={dark} strokeWidth={5} fill="none" />
      <Rect x={30.1} y={0} width={9.8} height={15.4} rx={3} fill={dark} />
    </Svg>
  );
}
