import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

type IconProps = {
  color?: string;
  size?: number;
};

/** B — bold tool */
export function EditTextBoldIcon({
  color = '#1A67FF',
  size = 24,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <G clipPath="url(#editTextBoldClip)">
        <Path
          d="M7.5 11.25H15C15.9946 11.25 16.9484 11.6451 17.6517 12.3483C18.3549 13.0516 18.75 14.0054 18.75 15C18.75 15.9946 18.3549 16.9484 17.6517 17.6517C16.9484 18.3549 15.9946 18.75 15 18.75H7.5V4.5H13.875C14.7701 4.5 15.6285 4.85558 16.2615 5.48851C16.8944 6.12145 17.25 6.97989 17.25 7.875C17.25 8.77011 16.8944 9.62855 16.2615 10.2615C15.6285 10.8944 14.7701 11.25 13.875 11.25"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      <Defs>
        <ClipPath id="editTextBoldClip">
          <Rect width={24} height={24} fill="white" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
