import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

type IconProps = {
  color?: string;
  size?: number;
  /** When true, matches Figma disabled state (opacity 0.4). */
  disabled?: boolean;
};

/** Redo (next) icon for quote edit header */
export function EditRedoIcon({
  color = '#000000',
  size = 24,
  disabled = false,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <G
        opacity={disabled ? 0.4 : 1}
        clipPath="url(#editRedoClip)">
        <Path
          d="M16.5 12.75L21 8.25L16.5 3.75"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M16.5 18.75H8.25C6.85761 18.75 5.52226 18.1969 4.53769 17.2123C3.55312 16.2277 3 14.8924 3 13.5C3 12.1076 3.55312 10.7723 4.53769 9.78769C5.52226 8.80312 6.85761 8.25 8.25 8.25H21"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      <Defs>
        <ClipPath id="editRedoClip">
          <Rect width={24} height={24} fill="white" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
