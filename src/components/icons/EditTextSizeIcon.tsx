import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

type IconProps = {
  color?: string;
  size?: number;
};

/** Aa — text size tool */
export function EditTextSizeIcon({
  color = '#1A67FF',
  size = 24,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <G clipPath="url(#editTextSizeClip)">
        <Path
          d="M13.5 18L7.5 5.25L1.5 18"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M18.75 18C20.4069 18 21.75 16.8247 21.75 15.375C21.75 13.9253 20.4069 12.75 18.75 12.75C17.0931 12.75 15.75 13.9253 15.75 15.375C15.75 16.8247 17.0931 18 18.75 18Z"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M21.75 18V12.375C21.75 10.9256 20.4066 9.75 18.75 9.75C17.8537 9.75 17.0494 9.95437 16.5 10.5"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M11.7349 14.25H3.26367"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      <Defs>
        <ClipPath id="editTextSizeClip">
          <Rect width={24} height={24} fill="white" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
