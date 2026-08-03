import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  EDIT_GRADIENT_PRESETS,
  type GradientPreset,
} from '../../data/editColorPalette';
import { createThemedStyles, useTheme } from '../../theme';
import { PaletteCheckIcon } from '../icons';

type GradientPaletteProps = {
  selectedId: string | null;
  onSelect: (preset: GradientPreset) => void;
};

export function GradientPalette({
  selectedId,
  onSelect,
}: GradientPaletteProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.grid}>
      {EDIT_GRADIENT_PRESETS.map(preset => {
        const selected = selectedId === preset.id;
        return (
          <Pressable
            key={preset.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(preset)}
            style={styles.cell}>
            <LinearGradient
              colors={[...preset.colors]}
              start={preset.start}
              end={preset.end}
              style={styles.swatch}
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
      marginBottom: 4,
    },
    swatch: {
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
