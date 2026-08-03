import Svg, { Circle, Path } from 'react-native-svg';

type IconProps = {
  size?: number;
};

/** White circle + blue pencil badge on quote text dashed border */
export function EditTextBadgeIcon({ size = 30 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 30 30" fill="none">
      <Circle
        cx={15}
        cy={15}
        r={12}
        fill="white"
        // Soft shadow approximation (RN SVG has limited filter support)
      />
      <Path
        d="M15.8896 20.0049H20.141"
        stroke="#1A67FF"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.705 10.2389C16.809 9.56685 15.5384 9.74819 14.8664 10.6435C14.8664 10.6435 11.5244 15.0955 10.365 16.6402C9.2057 18.1855 10.3024 20.1002 10.3024 20.1002C10.3024 20.1002 12.465 20.5975 13.6077 19.0742C14.751 17.5515 18.109 13.0775 18.109 13.0775C18.781 12.1822 18.6004 10.9109 17.705 10.2389Z"
        stroke="#1A67FF"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M14.0029 11.8076L17.2456 14.2416"
        stroke="#1A67FF"
        strokeLinecap="round"
      />
    </Svg>
  );
}
