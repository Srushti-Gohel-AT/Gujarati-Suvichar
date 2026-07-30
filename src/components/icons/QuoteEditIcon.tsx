import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

type IconProps = {
  size?: number;
};

const STROKE = 1.2;
const CX = 15;
const CY = 15;
const ARC_R = 15 - STROKE / 2;

/** Point on rim; θ in degrees, 0 = right, clockwise (SVG y-down). */
function rim(θDeg: number) {
  const θ = (θDeg * Math.PI) / 180;
  return {
    x: CX + ARC_R * Math.cos(θ),
    y: CY + ARC_R * Math.sin(θ),
  };
}

/**
 * Figma quote-card edit control — 30×30 circle + pen.
 * Single continuous TL/BR rims; gradient along each arc softens both tips
 * without segment gaps (which looked dotted).
 */
export function QuoteEditIcon({ size = 30 }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const tlFadeId = `editTlFade-${uid}`;
  const brFadeId = `editBrFade-${uid}`;

  const tlStart = rim(155);
  const tlEnd = rim(245);
  const brStart = rim(80);
  const brEnd = rim(10);

  return (
    <Svg width={size} height={size} viewBox="0 0 30 30" fill="none">
      <Defs>
        {/* Along-arc fade: transparent tips, solid middle — one continuous stroke */}
        <LinearGradient
          id={tlFadeId}
          x1={tlStart.x}
          y1={tlStart.y}
          x2={tlEnd.x}
          y2={tlEnd.y}
          gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#C8C8C8" stopOpacity="0" />
          <Stop offset="0.18" stopColor="#C8C8C8" stopOpacity="0.2" />
          <Stop offset="0.35" stopColor="#CECECE" stopOpacity="0.5" />
          <Stop offset="0.5" stopColor="#D0D0D0" stopOpacity="0.58" />
          <Stop offset="0.65" stopColor="#CECECE" stopOpacity="0.5" />
          <Stop offset="0.82" stopColor="#C8C8C8" stopOpacity="0.2" />
          <Stop offset="1" stopColor="#C8C8C8" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient
          id={brFadeId}
          x1={brStart.x}
          y1={brStart.y}
          x2={brEnd.x}
          y2={brEnd.y}
          gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#C0C0C0" stopOpacity="0" />
          <Stop offset="0.18" stopColor="#C4C4C4" stopOpacity="0.18" />
          <Stop offset="0.35" stopColor="#CACACA" stopOpacity="0.45" />
          <Stop offset="0.5" stopColor="#CECECE" stopOpacity="0.52" />
          <Stop offset="0.65" stopColor="#CACACA" stopOpacity="0.45" />
          <Stop offset="0.82" stopColor="#C4C4C4" stopOpacity="0.18" />
          <Stop offset="1" stopColor="#C0C0C0" stopOpacity="0" />
        </LinearGradient>
      </Defs>

      <Circle cx={CX} cy={CY} r={15} fill="white" fillOpacity={0.15} />

      <Path
        d={`M ${tlStart.x} ${tlStart.y} A ${ARC_R} ${ARC_R} 0 0 1 ${tlEnd.x} ${tlEnd.y}`}
        stroke={`url(#${tlFadeId})`}
        strokeWidth={STROKE}
        fill="none"
        strokeLinecap="round"
      />

      <Path
        d={`M ${brStart.x} ${brStart.y} A ${ARC_R} ${ARC_R} 0 0 0 ${brEnd.x} ${brEnd.y}`}
        stroke={`url(#${brFadeId})`}
        strokeWidth={STROKE}
        fill="none"
        strokeLinecap="round"
      />

      <Path
        d="M15.9531 20.3623H20.5081"
        stroke="white"
        strokeWidth={1.06667}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.8982 9.89919C16.9382 9.17919 15.5768 9.37347 14.8568 10.3328C14.8568 10.3328 11.276 15.1028 10.0339 16.7578C8.79175 18.4135 9.96675 20.4649 9.96675 20.4649C9.96675 20.4649 12.2839 20.9978 13.5082 19.3656C14.7332 17.7342 18.331 12.9406 18.331 12.9406C19.051 11.9813 18.8575 10.6192 17.8982 9.89919Z"
        stroke="white"
        strokeWidth={1.06667}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M13.9316 11.5796L17.4059 14.1874"
        stroke="white"
        strokeWidth={1.06667}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
