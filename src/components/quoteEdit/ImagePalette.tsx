import { useMemo } from 'react';
import { Image, Pressable, View } from 'react-native';
import {
  EDIT_IMAGE_PRESETS,
  type ImagePreset,
} from '../../data/editColorPalette';
import { createThemedStyles, useTheme } from '../../theme';
import { PaletteCheckIcon } from '../icons';

type ImagePaletteProps = {
  selectedId: string | null;
  onSelect: (preset: ImagePreset) => void;
};

export function ImagePalette({ selectedId, onSelect }: ImagePaletteProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.grid}>
      {EDIT_IMAGE_PRESETS.map(preset => {
        const selected = selectedId === preset.id;
        return (
          <Pressable
            key={preset.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(preset)}
            style={styles.cell}>
            <Image
              source={preset.source}
              style={styles.image}
              resizeMode="cover"
            />
            {selected ? (
              <View pointerEvents="none" style={styles.checkBadge}>
                <PaletteCheckIcon size={28} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return createThemedStyles(theme, _t => ({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 12,
    },
    cell: {
      width: '22.5%',
      aspectRatio: 1,
      borderRadius: 999,
      overflow: 'hidden',
      backgroundColor: '#E8E8E8',
      marginBottom: 4,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    checkBadge: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }));
}
