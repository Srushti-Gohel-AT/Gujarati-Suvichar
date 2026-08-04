import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type {
  GradientPreset,
  ImagePreset,
} from '../../data/editColorPalette';
import { strings } from '../../i18n';
import { createThemedStyles, useTheme } from '../../theme';
import { ColorPalette } from './ColorPalette';
import { EditToolSheet } from './EditToolSheet';
import { GradientPalette } from './GradientPalette';
import { ImagePalette } from './ImagePalette';

export type BackgroundTab = 'color' | 'gradient' | 'image';

type BackgroundSheetProps = {
  visible: boolean;
  activeTab: BackgroundTab;
  onTabChange: (tab: BackgroundTab) => void;
  selectedColor: string;
  onSelectColor: (color: string) => void;
  selectedGradientId: string | null;
  onSelectGradient: (preset: GradientPreset) => void;
  selectedImageId: string | null;
  onSelectImage: (preset: ImagePreset) => void;
  onClose: () => void;
  /** Quote-box background: solid colors only (no gradient/image tabs). */
  colorOnly?: boolean;
};

export function BackgroundSheet({
  visible,
  activeTab,
  onTabChange,
  selectedColor,
  onSelectColor,
  selectedGradientId,
  onSelectGradient,
  selectedImageId,
  onSelectImage,
  onClose,
  colorOnly = false,
}: BackgroundSheetProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const tabs: { key: BackgroundTab; label: string }[] = [
    { key: 'color', label: strings.quoteEdit.colorTab },
    { key: 'gradient', label: strings.quoteEdit.gradientTab },
    { key: 'image', label: strings.quoteEdit.imageTab },
  ];

  const resolvedTab: BackgroundTab = colorOnly ? 'color' : activeTab;

  return (
    <EditToolSheet
      visible={visible}
      title={strings.quoteEdit.background}
      onClose={onClose}>
      {colorOnly ? null : (
        <View style={styles.segment}>
          {tabs.map(item => {
            const active = resolvedTab === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (item.key !== activeTab) {
                    onTabChange(item.key);
                  }
                }}
                style={[styles.segmentItem, active && styles.segmentItemActive]}>
                <Text
                  style={[
                    styles.segmentLabel,
                    active && styles.segmentLabelActive,
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.contentWrap}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          {/* Keep panels mounted so tab switches don't remount / re-measure. */}
          <View
            style={
              resolvedTab === 'color' ? styles.panelActive : styles.panelInactive
            }
            pointerEvents={resolvedTab === 'color' ? 'auto' : 'none'}>
            <ColorPalette
              selectedColor={selectedColor}
              onSelect={onSelectColor}
            />
          </View>
          {colorOnly ? null : (
            <>
              <View
                style={
                  resolvedTab === 'gradient'
                    ? styles.panelActive
                    : styles.panelInactive
                }
                pointerEvents={resolvedTab === 'gradient' ? 'auto' : 'none'}>
                <GradientPalette
                  selectedId={selectedGradientId}
                  onSelect={onSelectGradient}
                />
              </View>
              <View
                style={
                  resolvedTab === 'image'
                    ? styles.panelActive
                    : styles.panelInactive
                }
                pointerEvents={resolvedTab === 'image' ? 'auto' : 'none'}>
                <ImagePalette
                  selectedId={selectedImageId}
                  onSelect={onSelectImage}
                />
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </EditToolSheet>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const layout = theme.components.quoteCardEdit;
  const isDark = theme.scheme === 'dark';

  return createThemedStyles(theme, _t => ({
    segment: {
      flexDirection: 'row',
      alignItems: 'center',
      height: layout.segmentHeight,
      backgroundColor: isDark
        ? 'rgba(40, 40, 40, 1)'
        : layout.segmentBackground,
      borderRadius: layout.segmentRadius,
      padding: layout.segmentPadding,
      gap: layout.segmentGap,
      marginBottom: 16,
    },
    segmentItem: {
      flex: 1,
      height: layout.segmentItemHeight,
      borderRadius: layout.segmentItemRadius,
      paddingHorizontal: layout.segmentItemPaddingHorizontal,
      paddingVertical: layout.segmentItemPaddingVertical,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentItemActive: {
      backgroundColor: isDark
        ? 'rgba(101, 178, 255, 1)'
        : layout.segmentActiveBackground,
    },
    segmentLabel: {
      fontFamily: 'AnekGujarati-Bold',
      fontSize: layout.segmentLabelSize,
      color: isDark
        ? 'rgba(229, 229, 229, 1)'
        : layout.segmentInactiveText,
      includeFontPadding: false,
      textAlign: 'center',
      letterSpacing: 0,
    },
    segmentLabelActive: {
      color: isDark ? '#FFFFFF' : layout.segmentActiveText,
    },
    contentWrap: {
      minHeight: 280,
      position: 'relative',
    },
    content: {
      paddingBottom: 8,
      minHeight: 280,
    },
    panelActive: {
      width: '100%',
    },
    panelInactive: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      opacity: 0,
      zIndex: -1,
    },
  }));
}
