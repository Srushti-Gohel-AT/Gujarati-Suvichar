import { useCallback, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  View,
} from 'react-native';
import {
  EDIT_COLOR_PALETTE,
  PALETTE_COLUMNS,
} from '../../data/editColorPalette';
import { createThemedStyles, useTheme } from '../../theme';

/** Overlap adjacent cells so subpixel rounding never leaves hairline gaps. */
const CELL_OVERLAP = 1;

type ColorPaletteProps = {
  selectedColor: string;
  onSelect: (color: string) => void;
};

export function ColorPalette({ selectedColor, onSelect }: ColorPaletteProps) {
  const { theme } = useTheme();
  const layout = theme.components.quoteCardEdit;
  const styles = useMemo(() => createPaletteStyles(theme), [theme]);
  const [gridWidth, setGridWidth] = useState(0);

  const onInnerLayout = useCallback((event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (width > 0 && Math.abs(width - gridWidth) > 0.5) {
      setGridWidth(width);
    }
  }, [gridWidth]);

  const rows = Math.ceil(EDIT_COLOR_PALETTE.length / PALETTE_COLUMNS);
  const cellSize = gridWidth > 0 ? gridWidth / PALETTE_COLUMNS : 0;

  return (
    <View style={styles.border}>
      <View
        style={[
          styles.inner,
          cellSize > 0 ? { height: cellSize * rows } : null,
        ]}
        onLayout={onInnerLayout}>
        {cellSize > 0
          ? EDIT_COLOR_PALETTE.map((color, index) => {
              const col = index % PALETTE_COLUMNS;
              const row = Math.floor(index / PALETTE_COLUMNS);
              const selected =
                color.toLowerCase() === selectedColor.toLowerCase();
              return (
                <Pressable
                  key={`${color}-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Color ${color}`}
                  accessibilityState={{ selected }}
                  onPress={() => onSelect(color)}
                  style={[
                    styles.cell,
                    {
                      left: col * cellSize,
                      top: row * cellSize,
                      width: cellSize + (col < PALETTE_COLUMNS - 1 ? CELL_OVERLAP : 0),
                      height: cellSize + (row < rows - 1 ? CELL_OVERLAP : 0),
                      backgroundColor: color,
                    },
                  ]}>
                  {selected ? (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.selection,
                        {
                          width: cellSize,
                          height: cellSize,
                          borderColor: layout.paletteSelectedBorderColor,
                          borderWidth: layout.paletteSelectedBorderWidth,
                        },
                      ]}
                    />
                  ) : null}
                </Pressable>
              );
            })
          : null}
      </View>
    </View>
  );
}

function createPaletteStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const layout = theme.components.quoteCardEdit;

  return createThemedStyles(theme, _t => ({
    border: {
      borderRadius: layout.paletteContainerRadius,
      borderWidth: layout.paletteContainerBorderWidth,
      borderColor: layout.paletteContainerBorderColor,
      overflow: 'hidden',
      width: '100%',
    },
    inner: {
      width: '100%',
      position: 'relative',
      minHeight: 1,
    },
    cell: {
      position: 'absolute',
      margin: 0,
      padding: 0,
    },
    selection: {
      position: 'absolute',
      top: 0,
      left: 0,
      zIndex: 1,
    },
  }));
}
