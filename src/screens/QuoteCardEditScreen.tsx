import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import {
  BackgroundSheet,
  BorderColorSheet,
  EditSliderSheet,
  QuoteEditPreview,
  liveEditPreviewStore,
} from '../components/quoteEdit';
import type { BackgroundTab } from '../components/quoteEdit';
import { RemoveWatermarkModal } from '../components/RemoveWatermarkModal';
import {
  CloseIcon,
  ChevronLeftIcon,
  EditBackgroundIcon,
  EditBorderColorIcon,
  EditBorderThicknessIcon,
  EditCornerRadiusIcon,
  EditRedoIcon,
  EditShareIcon,
  EditUndoIcon,
} from '../components/icons';
import type { GradientPreset, ImagePreset } from '../data/editColorPalette';
import { POPULAR_QUOTES } from '../data/popularQuotes';
import { strings } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { createThemedStyles, useTheme } from '../theme';
import type { AppliedBackground } from '../types/quoteCardStyle';
import { shareQuoteImage } from '../utils/shareQuoteImage';
import { showToast } from '../utils/showToast';
import { stripHtml } from '../utils/stripHtml';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

type EditTool =
  | 'background'
  | 'borderColor'
  | 'borderThickness'
  | 'cornerThickness'
  | null;

type EditSnapshot = {
  backgroundColor: string;
  sheetBackgroundTab: BackgroundTab;
  appliedBackground: AppliedBackground;
  borderColor: string;
  borderWidthPx: number;
  cornerRadiusPercent: number;
};

type RootNavigation = StackNavigationProp<RootStackParamList, 'QuoteCardEdit'>;
type EditRoute = RouteProp<RootStackParamList, 'QuoteCardEdit'>;

function snapshotKey(snapshot: EditSnapshot): string {
  const bg =
    snapshot.appliedBackground.kind === 'color'
      ? `c:${snapshot.appliedBackground.color}`
      : snapshot.appliedBackground.kind === 'gradient'
        ? `g:${snapshot.appliedBackground.preset.id}`
        : `i:${snapshot.appliedBackground.preset.id}`;
  return [
    bg,
    snapshot.backgroundColor,
    snapshot.borderColor,
    snapshot.borderWidthPx,
    snapshot.cornerRadiusPercent,
  ].join('|');
}

export function QuoteCardEditScreen() {
  const { theme } = useTheme();
  const layout = theme.components.quoteCardEdit;
  const { subcategoryHeader } = theme.components;
  const navigation = useNavigation<RootNavigation>();
  const route = useRoute<EditRoute>();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);

  const quoteId = route.params?.quoteId;
  const initialBackground = route.params?.backgroundColor;

  const quote = useMemo(
    () =>
      quoteId
        ? POPULAR_QUOTES.find(item => item.id === quoteId)
        : undefined,
    [quoteId],
  );

  const fallbackColor =
    initialBackground ??
    theme.components.homePopularQuote.cardBackgrounds[0] ??
    '#CC2E49';

  const initialSnapshot = useMemo<EditSnapshot>(
    () => ({
      backgroundColor: fallbackColor,
      sheetBackgroundTab: 'color',
      appliedBackground: { kind: 'color', color: fallbackColor },
      borderColor: layout.defaultBorderColor,
      borderWidthPx: layout.defaultBorderWidthPx,
      cornerRadiusPercent: layout.defaultCornerRadiusPercent,
    }),
    [fallbackColor, layout],
  );

  const baselineKeyRef = useRef(snapshotKey(initialSnapshot));
  const [history, setHistory] = useState(() => ({
    past: [] as EditSnapshot[],
    present: initialSnapshot,
    future: [] as EditSnapshot[],
  }));
  const [activeTool, setActiveTool] = useState<EditTool>(null);
  const [showWatermark, setShowWatermark] = useState(true);
  const [watermarkModalVisible, setWatermarkModalVisible] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  /** True while a slider is dragging — marks dirty without re-rendering every frame. */
  const [sliderLive, setSliderLive] = useState(false);

  const previewRef = useRef<View>(null);
  const present = history.present;
  const isDirty =
    snapshotKey(present) !== baselineKeyRef.current || sliderLive;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const commitSnapshot = useCallback(
    (updater: (prev: EditSnapshot) => EditSnapshot) => {
      setHistory(current => {
        const next = updater(current.present);
        if (snapshotKey(next) === snapshotKey(current.present)) {
          return current;
        }
        return {
          past: [...current.past, current.present],
          present: next,
          future: [],
        };
      });
    },
    [],
  );

  /** Coalesce rapid slider updates into a single undo step. */
  const commitCoalesced = useCallback(
    (patch: Partial<EditSnapshot>, coalesceFields: (keyof EditSnapshot)[]) => {
      setHistory(current => {
        const next = { ...current.present, ...patch };
        if (snapshotKey(next) === snapshotKey(current.present)) {
          return current;
        }
        const lastPast = current.past[current.past.length - 1];
        if (lastPast) {
          const merged = { ...lastPast } as EditSnapshot;
          for (const field of coalesceFields) {
            (merged as Record<string, unknown>)[field] = next[field];
          }
          if (snapshotKey(merged) === snapshotKey(next)) {
            return {
              ...current,
              present: next,
              future: [],
            };
          }
        }
        return {
          past: [...current.past, current.present],
          present: next,
          future: [],
        };
      });
    },
    [],
  );

  const undo = useCallback(() => {
    liveEditPreviewStore.clear();
    setSliderLive(false);
    setHistory(current => {
      if (current.past.length === 0) return current;
      const previous = current.past[current.past.length - 1];
      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [current.present, ...current.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    liveEditPreviewStore.clear();
    setSliderLive(false);
    setHistory(current => {
      if (current.future.length === 0) return current;
      const [next, ...rest] = current.future;
      return {
        past: [...current.past, current.present],
        present: next,
        future: rest,
      };
    });
  }, []);

  const onSharePress = useCallback(async () => {
    try {
      if (!previewRef.current) return;
      setIsCapturing(true);
      // Let chrome (dash / badge / watermark) unmount before capture.
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      const base64 = await captureRef(previewRef, {
        format: 'jpg',
        quality: 0.92,
        result: 'base64',
      });
      setIsCapturing(false);
      if (!base64) return;
      const didShare = await shareQuoteImage(base64, quoteId ?? 'edit');
      if (!didShare) return;
      showToast(strings.actions.shared);
    } catch (e: unknown) {
      setIsCapturing(false);
      const message = e instanceof Error ? e.message : '';
      if (message.includes('User did not share')) return;
      showToast(strings.actions.shareFailed);
    }
  }, [quoteId]);

  const handleDiscard = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleSave = useCallback(() => {
    // Confirm edits on this screen only — stay here so the user can share.
    liveEditPreviewStore.clear();
    setSliderLive(false);
    baselineKeyRef.current = snapshotKey(present);
    setHistory(current => ({
      past: [],
      present: current.present,
      future: [],
    }));
    showToast(strings.quoteEdit.saved);
  }, [present]);

  useLayoutEffect(() => {
    const isDark = theme.scheme === 'dark';
    const headerBackground = isDark
      ? 'rgba(17, 17, 17, 1)'
      : subcategoryHeader.background;
    const headerBorder = isDark
      ? 'rgba(102, 102, 102, 1)'
      : subcategoryHeader.borderColor;
    const headerIconColor = isDark ? '#FFFFFF' : '#000000';
    const saveColor = isDark
      ? 'rgba(101, 178, 255, 1)'
      : 'rgba(26, 103, 255, 1)';

    if (isDirty) {
      navigation.setOptions({
        title: '',
        headerTitle: () => null,
        headerLeft: () => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: subcategoryHeader.paddingHorizontal,
            }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.quoteEdit.discard}
              hitSlop={8}
              onPress={handleDiscard}
              style={{
                width: 24,
                height: 24,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <CloseIcon color={headerIconColor} size={20} />
            </Pressable>
            <View
              style={{
                width: 1,
                height: 20,
                backgroundColor: isDark
                  ? 'rgba(229, 229, 229, 1)'
                  : headerBorder,
                marginHorizontal: 12,
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.quoteEdit.undo}
              accessibilityState={{ disabled: !canUndo }}
              disabled={!canUndo}
              hitSlop={8}
              onPress={undo}
              style={{
                width: 24,
                height: 24,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16,
              }}>
              <EditUndoIcon
                color={headerIconColor}
                size={24}
                disabled={!canUndo}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.quoteEdit.redo}
              accessibilityState={{ disabled: !canRedo }}
              disabled={!canRedo}
              hitSlop={8}
              onPress={redo}
              style={{
                width: 24,
                height: 24,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <EditRedoIcon
                color={headerIconColor}
                size={24}
                disabled={!canRedo}
              />
            </Pressable>
          </View>
        ),
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.quoteEdit.save}
            hitSlop={8}
            onPress={handleSave}
            style={{
              paddingRight: subcategoryHeader.paddingHorizontal,
              paddingVertical: 4,
            }}>
            <Text
              style={{
                fontFamily: 'AnekGujarati-Medium',
                fontSize: 18,
                color: saveColor,
                letterSpacing: 0,
                textAlign: 'center',
                includeFontPadding: false,
              }}>
              {strings.quoteEdit.save}
            </Text>
          </Pressable>
        ),
        headerLeftContainerStyle: {
          paddingLeft: 0,
        },
        headerRightContainerStyle: {
          paddingRight: 0,
        },
      });
      return;
    }

    navigation.setOptions({
      title: strings.navigation.quoteCardEditTitle,
      headerTitle: undefined,
      headerLeftContainerStyle: {
        paddingLeft: subcategoryHeader.paddingHorizontal,
      },
      headerRightContainerStyle: {
        paddingRight: subcategoryHeader.paddingHorizontal,
      },
      headerLeft: () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={{
            width: subcategoryHeader.backIconSize,
            height: subcategoryHeader.backIconSize,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <ChevronLeftIcon
            color={theme.colors.textPrimary}
            size={subcategoryHeader.backIconSize}
          />
        </Pressable>
      ),
      headerRight: () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.quoteEdit.share}
          hitSlop={8}
          onPress={() => void onSharePress()}
          style={{
            width: 24,
            height: 24,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <EditShareIcon color={theme.colors.textPrimary} size={24} />
        </Pressable>
      ),
      headerStyle: {
        backgroundColor: headerBackground,
        elevation: 0,
        shadowOpacity: 0,
        borderBottomWidth: subcategoryHeader.borderWidth,
        borderBottomColor: headerBorder,
        ...(Platform.OS === 'android'
          ? { height: subcategoryHeader.barHeight + 24 }
          : null),
      },
    });
  }, [
    isDirty,
    canUndo,
    canRedo,
    navigation,
    theme,
    subcategoryHeader,
    handleDiscard,
    handleSave,
    undo,
    redo,
    onSharePress,
  ]);

  const onPreviewLayout = useCallback((_width: number) => {}, []);

  const plainText = quote
    ? stripHtml(quote.shaayriText)
        .replace(/^["“]+/, '')
        .replace(/["”]+$/, '')
    : '';
  const quoteText = plainText ? `"${plainText}"` : '';

  const toggleTool = useCallback((tool: Exclude<EditTool, null>) => {
    setActiveTool(current => (current === tool ? null : tool));
  }, []);

  const closeSheet = useCallback(() => {
    liveEditPreviewStore.clear();
    setSliderLive(false);
    setActiveTool(null);
  }, []);

  const handleSelectColor = useCallback(
    (color: string) => {
      commitSnapshot(prev => ({
        ...prev,
        backgroundColor: color,
        sheetBackgroundTab: 'color',
        appliedBackground: { kind: 'color', color },
      }));
    },
    [commitSnapshot],
  );

  const handleSelectGradient = useCallback(
    (preset: GradientPreset) => {
      commitSnapshot(prev => ({
        ...prev,
        sheetBackgroundTab: 'gradient',
        appliedBackground: { kind: 'gradient', preset },
      }));
    },
    [commitSnapshot],
  );

  const handleSelectImage = useCallback(
    (preset: ImagePreset) => {
      commitSnapshot(prev => ({
        ...prev,
        sheetBackgroundTab: 'image',
        appliedBackground: { kind: 'image', preset },
      }));
    },
    [commitSnapshot],
  );

  const isDark = theme.scheme === 'dark';
  const toolbarIconColor = isDark
    ? 'rgba(101, 178, 255, 1)'
    : layout.toolbarIconColor;

  const tools = [
    {
      key: 'background' as const,
      label: strings.quoteEdit.background,
      icon: (
        <EditBackgroundIcon
          color={toolbarIconColor}
          size={layout.toolbarIconSize}
        />
      ),
    },
    {
      key: 'borderColor' as const,
      label: strings.quoteEdit.borderColor,
      icon: (
        <EditBorderColorIcon
          color={toolbarIconColor}
          size={layout.toolbarIconSize}
        />
      ),
    },
    {
      key: 'borderThickness' as const,
      label: strings.quoteEdit.borderThickness,
      icon: (
        <EditBorderThicknessIcon
          color={toolbarIconColor}
          size={layout.toolbarIconSize}
        />
      ),
    },
    {
      key: 'cornerThickness' as const,
      label: strings.quoteEdit.cornerThickness,
      icon: (
        <EditCornerRadiusIcon
          color={toolbarIconColor}
          size={layout.toolbarIconSize}
        />
      ),
    },
  ];

  if (!quote) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Quote not found</Text>
      </View>
    );
  }

  const { appliedBackground, borderColor } = present;

  return (
    <View style={styles.container}>
      <View style={styles.canvas}>
        <QuoteEditPreview
          ref={previewRef}
          quoteText={quoteText}
          appliedBackground={appliedBackground}
          borderColor={borderColor}
          borderWidthPx={present.borderWidthPx}
          cornerRadiusPercent={present.cornerRadiusPercent}
          isCapturing={isCapturing}
          showWatermark={showWatermark}
          onHideWatermark={() => setWatermarkModalVisible(true)}
          onPreviewWidth={onPreviewLayout}
        />
      </View>

      <RemoveWatermarkModal
        visible={watermarkModalVisible}
        onClose={() => setWatermarkModalVisible(false)}
        onWatchAd={() => {
          setShowWatermark(false);
          setWatermarkModalVisible(false);
        }}
      />

      <View
        style={[
          styles.toolbar,
          { paddingBottom: layout.toolbarPaddingBottom + insets.bottom },
        ]}>
        {tools.map(tool => {
          const active = activeTool === tool.key;
          return (
            <Pressable
              key={tool.key}
              accessibilityRole="button"
              accessibilityLabel={tool.label}
              accessibilityState={{ selected: active }}
              onPress={() => toggleTool(tool.key)}
              style={({ pressed }) => [
                styles.toolItem,
                pressed && styles.toolPressed,
              ]}>
              <View
                style={[
                  styles.toolIconCircle,
                  active && styles.toolIconCircleActive,
                ]}>
                {tool.icon}
              </View>
              <Text
                style={[styles.toolLabel, active && styles.toolLabelActive]}
                numberOfLines={1}>
                {tool.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <BackgroundSheet
        visible={activeTool === 'background'}
        activeTab={present.sheetBackgroundTab}
        onTabChange={tab =>
          setHistory(current => ({
            ...current,
            present: { ...current.present, sheetBackgroundTab: tab },
          }))
        }
        selectedColor={present.backgroundColor}
        onSelectColor={handleSelectColor}
        selectedGradientId={
          appliedBackground.kind === 'gradient'
            ? appliedBackground.preset.id
            : null
        }
        onSelectGradient={handleSelectGradient}
        selectedImageId={
          appliedBackground.kind === 'image'
            ? appliedBackground.preset.id
            : null
        }
        onSelectImage={handleSelectImage}
        onClose={closeSheet}
      />
      <BorderColorSheet
        visible={activeTool === 'borderColor'}
        selectedColor={borderColor}
        onSelectColor={color => {
          commitSnapshot(prev => ({
            ...prev,
            borderColor: color,
            borderWidthPx: prev.borderWidthPx === 0 ? 2 : prev.borderWidthPx,
          }));
        }}
        onClose={closeSheet}
      />
      <EditSliderSheet
        visible={activeTool === 'borderThickness'}
        title={strings.quoteEdit.borderThickness}
        value={present.borderWidthPx}
        minimumValue={0}
        maximumValue={layout.maxBorderWidthPx}
        step={1}
        formatValue={v => `${Math.round(v)}px`}
        onSlidingStart={() => setSliderLive(true)}
        onValueChange={liveEditPreviewStore.setBorderWidthPx}
        onSlidingComplete={value => {
          commitCoalesced({ borderWidthPx: Math.round(value) }, [
            'borderWidthPx',
          ]);
          liveEditPreviewStore.clear();
          setSliderLive(false);
        }}
        onClose={closeSheet}
      />
      <EditSliderSheet
        visible={activeTool === 'cornerThickness'}
        title={strings.quoteEdit.cornerThickness}
        value={present.cornerRadiusPercent}
        minimumValue={0}
        maximumValue={100}
        step={1}
        formatValue={v => `${Math.round(v)}%`}
        onSlidingStart={() => setSliderLive(true)}
        onValueChange={liveEditPreviewStore.setCornerRadiusPercent}
        onSlidingComplete={value => {
          commitCoalesced({ cornerRadiusPercent: Math.round(value) }, [
            'cornerRadiusPercent',
          ]);
          liveEditPreviewStore.clear();
          setSliderLive(false);
        }}
        onClose={closeSheet}
      />
    </View>
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const layout = theme.components.quoteCardEdit;
  const isDark = theme.scheme === 'dark';

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    canvas: {
      flex: 1,
      backgroundColor: t.colors.background,
      paddingHorizontal: layout.previewHorizontalInset,
      paddingTop: 16,
      alignItems: 'center',
    },
    toolbar: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'flex-start',
      backgroundColor: isDark ? 'rgba(17, 17, 17, 1)' : t.colors.surface,
      borderTopWidth: 1,
      borderTopColor: isDark
        ? 'rgba(102, 102, 102, 1)'
        : layout.toolbarBorderColor,
      paddingTop: layout.toolbarPaddingTop,
    },
    toolItem: {
      width: layout.toolbarItemWidth,
      minHeight: layout.toolbarItemHeight,
      alignItems: 'center',
      gap: layout.toolbarItemGap,
    },
    toolPressed: {
      opacity: 0.7,
    },
    toolIconCircle: {
      width: layout.toolbarIconCircleSize,
      height: layout.toolbarIconCircleSize,
      borderRadius: layout.toolbarIconCircleSize / 2,
      backgroundColor: isDark
        ? 'rgba(176, 176, 176, 0.12)'
        : layout.toolbarIconCircleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toolIconCircleActive: isDark
      ? {
          backgroundColor: 'rgba(176, 176, 176, 0.2)',
        }
      : {
          backgroundColor: '#D6E8FF',
          borderWidth: 1.5,
          borderColor: layout.toolbarIconColor,
        },
    toolLabel: {
      fontFamily: 'AnekGujarati-Medium',
      fontSize: layout.toolbarLabelSize,
      color: isDark ? '#FFFFFF' : layout.toolbarLabelColor,
      textAlign: 'center',
      includeFontPadding: false,
      letterSpacing: 0,
    },
    toolLabelActive: {
      color: isDark ? '#FFFFFF' : layout.toolbarIconColor,
    },
    emptyText: {
      ...t.typography.body,
      color: t.colors.textMuted,
      textAlign: 'center',
      marginTop: 40,
    },
  }));
}

