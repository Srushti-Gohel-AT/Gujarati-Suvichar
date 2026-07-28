import { EditSlider } from './EditSlider';
import { EditToolSheet } from './EditToolSheet';

type EditSliderSheetProps = {
  visible: boolean;
  title: string;
  value: number;
  minimumValue: number;
  maximumValue: number;
  step?: number;
  formatValue: (value: number) => string;
  onValueChange: (value: number) => void;
  onSlidingStart?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  onClose: () => void;
};

export function EditSliderSheet({
  visible,
  title,
  value,
  minimumValue,
  maximumValue,
  step,
  formatValue,
  onValueChange,
  onSlidingStart,
  onSlidingComplete,
  onClose,
}: EditSliderSheetProps) {
  return (
    <EditToolSheet visible={visible} title={title} onClose={onClose}>
      <EditSlider
        value={value}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={step}
        formatValue={formatValue}
        onValueChange={onValueChange}
        onSlidingStart={onSlidingStart}
        onSlidingComplete={onSlidingComplete}
      />
    </EditToolSheet>
  );
}
