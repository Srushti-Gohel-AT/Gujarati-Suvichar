import { strings } from '../../i18n';
import { ColorPalette } from './ColorPalette';
import { EditToolSheet } from './EditToolSheet';

type TextColorSheetProps = {
  visible: boolean;
  selectedColor: string;
  onSelectColor: (color: string) => void;
  onClose: () => void;
};

export function TextColorSheet({
  visible,
  selectedColor,
  onSelectColor,
  onClose,
}: TextColorSheetProps) {
  return (
    <EditToolSheet
      visible={visible}
      title={strings.quoteEdit.textColor}
      onClose={onClose}>
      <ColorPalette selectedColor={selectedColor} onSelect={onSelectColor} />
    </EditToolSheet>
  );
}
