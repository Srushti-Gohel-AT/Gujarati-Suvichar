import { strings } from '../../i18n';
import { ColorPalette } from './ColorPalette';
import { EditToolSheet } from './EditToolSheet';

type BorderColorSheetProps = {
  visible: boolean;
  selectedColor: string;
  onSelectColor: (color: string) => void;
  onClose: () => void;
};

export function BorderColorSheet({
  visible,
  selectedColor,
  onSelectColor,
  onClose,
}: BorderColorSheetProps) {
  return (
    <EditToolSheet
      visible={visible}
      title={strings.quoteEdit.borderColor}
      onClose={onClose}>
      <ColorPalette selectedColor={selectedColor} onSelect={onSelectColor} />
    </EditToolSheet>
  );
}
