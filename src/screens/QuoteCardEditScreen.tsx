import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
  type FlatList as FlatListType,
} from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import type { ListRenderItem } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import {
  BackgroundSheet,
  BorderColorSheet,
  EditSliderSheet,
  QuoteEditPreview,
  TextColorSheet,
  liveEditPreviewStore,
} from '../components/quoteEdit';
import type { BackgroundTab } from '../components/quoteEdit';
import { DiscardConfirmModal } from '../components/DiscardConfirmModal';
import { RemoveWatermarkModal } from '../components/RemoveWatermarkModal';
import {
  CloseIcon,
  ChevronLeftIcon,
  EditAlignCenterIcon,
  EditAlignLeftIcon,
  EditAlignRightIcon,
  EditBackgroundIcon,
  EditBorderColorIcon,
  EditBorderThicknessIcon,
  EditCornerRadiusIcon,
  EditLineSpacingIcon,
  EditRedoIcon,
  EditShareIcon,
  EditTextBoldIcon,
  EditTextColorIcon,
  EditTextSizeIcon,
  EditUndoIcon,
} from '../components/icons';
import type { GradientPreset, ImagePreset } from '../data/editColorPalette';
import { POPULAR_QUOTES } from '../data/popularQuotes';
import { strings } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { createThemedStyles, useTheme } from '../theme';
import type {
  AppliedBackground,
  QuoteTextAlign,
} from '../types/quoteCardStyle';
import { createEditedImagePost } from '../api/editedImagePosts';
import { useFavoriteActions } from '../context/FavoritesContext';
import { shareQuoteImage } from '../utils/shareQuoteImage';
import { showToast } from '../utils/showToast';
import { stripHtml } from '../utils/stripHtml';
import {
  contentParams,
  logPostEditShared,
  logRemoveWatermark,
} from '../analytics';
import {
  useNavigation,
  useRoute,
  type NavigationAction,
  type RouteProp,
} from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

type CardEditTool =
  | 'background'
  | 'borderColor'
  | 'borderThickness'
  | 'cornerThickness';

type TextEditTool =
  | 'textSize'
  | 'textColor'
  | 'bold'
  | 'alignment'
  | 'lineSpacing';

type EditTool = CardEditTool | TextEditTool | null;

type ToolbarToolItem = {
  key: Exclude<EditTool, null>;
  label: string;
  icon: ReactNode;
};

const TEXT_TOOLS: TextEditTool[] = [
  'textSize',
  'textColor',
  'bold',
  'alignment',
  'lineSpacing',
];

const ALIGNMENT_CYCLE: QuoteTextAlign[] = ['left', 'center', 'right'];

function nextTextAlign(current: QuoteTextAlign): QuoteTextAlign {
  const index = ALIGNMENT_CYCLE.indexOf(current);
  return ALIGNMENT_CYCLE[(index + 1) % ALIGNMENT_CYCLE.length];
}

function isTextTool(tool: Exclude<EditTool, null>): tool is TextEditTool {
  return (TEXT_TOOLS as string[]).includes(tool);
}

type EditSnapshot = {
  backgroundColor: string;
  sheetBackgroundTab: BackgroundTab;
  appliedBackground: AppliedBackground;
  textColor: string;
  fontSizePx: number;
  isBold: boolean;
  textAlign: QuoteTextAlign;
  lineHeightPx: number;
  quoteBoxBackgroundColor: string;
  quoteBoxSheetBackgroundTab: BackgroundTab;
  quoteBoxBackground: AppliedBackground | null;
  quoteBoxBorderColor: string;
  quoteBoxBorderWidthPx: number;
  quoteBoxCornerRadiusPercent: number;
  /** False = dashed edit chrome; true after user edits border color/thickness. */
  quoteBoxBorderSolid: boolean;
  borderColor: string;
  borderWidthPx: number;
  cornerRadiusPercent: number;
};

type RootNavigation = StackNavigationProp<RootStackParamList, 'QuoteCardEdit'>;
type EditRoute = RouteProp<RootStackParamList, 'QuoteCardEdit'>;

function appliedBackgroundKey(bg: AppliedBackground | null): string {
  if (!bg) {
    return 'none';
  }
  if (bg.kind === 'color') {
    return `c:${bg.color}`;
  }
  if (bg.kind === 'gradient') {
    return `g:${bg.preset.id}`;
  }
  return `i:${bg.preset.id}`;
}

function snapshotKey(snapshot: EditSnapshot): string {
  return [
    appliedBackgroundKey(snapshot.appliedBackground),
    snapshot.backgroundColor,
    snapshot.textColor,
    snapshot.fontSizePx,
    snapshot.isBold ? '1' : '0',
    snapshot.textAlign,
    snapshot.lineHeightPx,
    appliedBackgroundKey(snapshot.quoteBoxBackground),
    snapshot.quoteBoxBackgroundColor,
    snapshot.quoteBoxBorderColor,
    snapshot.quoteBoxBorderWidthPx,
    snapshot.quoteBoxCornerRadiusPercent,
    snapshot.quoteBoxBorderSolid ? '1' : '0',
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
  const { width: windowWidth } = useWindowDimensions();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);

  const quoteId = route.params?.quoteId;
  const quoteTextParam = route.params?.quoteText;
  const initialBackground = route.params?.backgroundColor;
  const analyticsCategory = route.params?.analyticsCategory;
  const sourceAnalyticsScreen = route.params?.analyticsScreen;
  const { incrementShareCount } = useFavoriteActions();

  const editAnalytics = useCallback(
    () =>
      contentParams(
        quoteId ?? 'edit',
        'quote_edit',
        analyticsCategory ?? sourceAnalyticsScreen ?? 'none',
      ),
    [quoteId, analyticsCategory, sourceAnalyticsScreen],
  );

  const quote = useMemo(() => {
    if (quoteId && quoteTextParam) {
      return {
        id: quoteId,
        shaayriText: quoteTextParam,
        favoriteCount: 0,
        shareCount: 0,
        copyCount: 0,
        downloadCount: 0,
        isFavorite: false,
      };
    }
    return quoteId
      ? POPULAR_QUOTES.find(item => item.id === quoteId)
      : undefined;
  }, [quoteId, quoteTextParam]);

  const fallbackColor =
    initialBackground ??
    theme.components.homePopularQuote.cardBackgrounds[0] ??
    '#CC2E49';

  const initialSnapshot = useMemo<EditSnapshot>(
    () => ({
      backgroundColor: fallbackColor,
      sheetBackgroundTab: 'color',
      appliedBackground: { kind: 'color', color: fallbackColor },
      textColor: layout.defaultTextColor,
      fontSizePx: layout.defaultFontSizePx,
      isBold: false,
      textAlign: 'center',
      lineHeightPx: layout.defaultLineHeightPx,
      quoteBoxBackgroundColor: layout.defaultQuoteBoxBorderColor,
      quoteBoxSheetBackgroundTab: 'color',
      quoteBoxBackground: null,
      quoteBoxBorderColor: layout.defaultQuoteBoxBorderColor,
      quoteBoxBorderWidthPx: layout.defaultQuoteBoxBorderWidthPx,
      quoteBoxCornerRadiusPercent: layout.defaultQuoteBoxCornerRadiusPercent,
      quoteBoxBorderSolid: false,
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
  const [isTextEditing, setIsTextEditing] = useState(false);
  const [showWatermark, setShowWatermark] = useState(true);
  const [watermarkModalVisible, setWatermarkModalVisible] = useState(false);
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const pendingLeaveActionRef = useRef<NavigationAction | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  /** True while a slider is dragging — marks dirty without re-rendering every frame. */
  const [sliderLive, setSliderLive] = useState(false);

  /** 4 bg tools: full space-around gap; text tools: tighter gap for scrolling. */
  const toolbarSpacing = useMemo(() => {
    const itemWidth = layout.toolbarItemWidth;
    const referenceCount = 4;
    const freeSpace = Math.max(0, windowWidth - referenceCount * itemWidth);
    const fullGap = freeSpace / referenceCount;
    return {
      edgeInset: freeSpace / (referenceCount * 2),
      itemGap: isTextEditing ? fullGap * 0.65 : fullGap,
      itemWidth,
    };
  }, [isTextEditing, layout.toolbarItemWidth, windowWidth]);

  const previewRef = useRef<View>(null);
  const toolbarListRef = useRef<FlatListType<ToolbarToolItem>>(null);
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
      if (quoteId) {
        incrementShareCount(quoteId);
        void createEditedImagePost({
          postId: quoteId,
          imageBase64: base64,
        }).catch(() => {});
      }
      void logPostEditShared(editAnalytics());
      showToast(strings.actions.shared);
    } catch (e: unknown) {
      setIsCapturing(false);
      const message = e instanceof Error ? e.message : '';
      if (message.includes('User did not share')) return;
      showToast(strings.actions.shareFailed);
    }
  }, [quoteId, editAnalytics, incrementShareCount]);

  const handleDiscard = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const allowLeaveRef = useRef(false);

  const handleDiscardCancel = useCallback(() => {
    pendingLeaveActionRef.current = null;
    setDiscardModalVisible(false);
  }, []);

  const handleDiscardConfirm = useCallback(() => {
    const action = pendingLeaveActionRef.current;
    pendingLeaveActionRef.current = null;
    setDiscardModalVisible(false);
    allowLeaveRef.current = true;
    liveEditPreviewStore.clear();
    setSliderLive(false);
    if (action) {
      navigation.dispatch(action);
    } else {
      navigation.goBack();
    }
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', e => {
      if (allowLeaveRef.current || !isDirty) {
        return;
      }

      e.preventDefault();
      pendingLeaveActionRef.current = e.data.action;
      setDiscardModalVisible(true);
    });

    return unsubscribe;
  }, [navigation, isDirty]);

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

  const toggleTool = useCallback(
    (tool: Exclude<EditTool, null>) => {
      if (tool === 'bold') {
        commitSnapshot(prev => ({
          ...prev,
          isBold: !prev.isBold,
        }));
        return;
      }
      if (tool === 'alignment') {
        commitSnapshot(prev => ({
          ...prev,
          textAlign: nextTextAlign(prev.textAlign),
        }));
        return;
      }
      if (
        isTextTool(tool) &&
        tool !== 'textColor' &&
        tool !== 'textSize' &&
        tool !== 'lineSpacing'
      ) {
        showToast(strings.quoteEdit.comingSoon);
        return;
      }
      setActiveTool(current => (current === tool ? null : tool));
    },
    [commitSnapshot],
  );

  const closeSheet = useCallback(() => {
    liveEditPreviewStore.clear();
    setSliderLive(false);
    setActiveTool(null);
  }, []);

  const handleEditTextPress = useCallback(() => {
    closeSheet();
    setIsTextEditing(current => !current);
  }, [closeSheet]);

  const handleSelectColor = useCallback(
    (color: string) => {
      if (isTextEditing) {
        commitSnapshot(prev => ({
          ...prev,
          quoteBoxBackgroundColor: color,
          quoteBoxSheetBackgroundTab: 'color',
          quoteBoxBackground: { kind: 'color', color },
        }));
        return;
      }
      commitSnapshot(prev => ({
        ...prev,
        backgroundColor: color,
        sheetBackgroundTab: 'color',
        appliedBackground: { kind: 'color', color },
      }));
    },
    [commitSnapshot, isTextEditing],
  );

  const handleSelectGradient = useCallback(
    (preset: GradientPreset) => {
      if (isTextEditing) {
        return;
      }
      commitSnapshot(prev => ({
        ...prev,
        sheetBackgroundTab: 'gradient',
        appliedBackground: { kind: 'gradient', preset },
      }));
    },
    [commitSnapshot, isTextEditing],
  );

  const handleSelectImage = useCallback(
    (preset: ImagePreset) => {
      if (isTextEditing) {
        return;
      }
      commitSnapshot(prev => ({
        ...prev,
        sheetBackgroundTab: 'image',
        appliedBackground: { kind: 'image', preset },
      }));
    },
    [commitSnapshot, isTextEditing],
  );

  const isDark = theme.scheme === 'dark';
  const toolbarIconColor = isDark
    ? 'rgba(101, 178, 255, 1)'
    : layout.toolbarIconColor;

  const tools = useMemo((): ToolbarToolItem[] => {
    const AlignIcon =
      present.textAlign === 'left'
        ? EditAlignLeftIcon
        : present.textAlign === 'right'
          ? EditAlignRightIcon
          : EditAlignCenterIcon;

    const textTools: ToolbarToolItem[] = [
      {
        key: 'textSize',
        label: strings.quoteEdit.textSize,
        icon: (
          <EditTextSizeIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
      {
        key: 'textColor',
        label: strings.quoteEdit.textColor,
        icon: (
          <EditTextColorIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
      {
        key: 'bold',
        label: strings.quoteEdit.bold,
        icon: (
          <EditTextBoldIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
      {
        key: 'alignment',
        label: strings.quoteEdit.alignment,
        icon: (
          <AlignIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
      {
        key: 'lineSpacing',
        label: strings.quoteEdit.lineSpacing,
        icon: (
          <EditLineSpacingIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
    ];

    const cardTools: ToolbarToolItem[] = [
      {
        key: 'background',
        label: strings.quoteEdit.background,
        icon: (
          <EditBackgroundIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
      {
        key: 'borderColor',
        label: strings.quoteEdit.borderColor,
        icon: (
          <EditBorderColorIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
      {
        key: 'borderThickness',
        label: strings.quoteEdit.borderThickness,
        icon: (
          <EditBorderThicknessIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
      {
        key: 'cornerThickness',
        label: strings.quoteEdit.cornerThickness,
        icon: (
          <EditCornerRadiusIcon
            color={toolbarIconColor}
            size={layout.toolbarIconSize}
          />
        ),
      },
    ];

    return isTextEditing ? [...textTools, ...cardTools] : cardTools;
  }, [
    isTextEditing,
    layout.toolbarIconSize,
    present.textAlign,
    toolbarIconColor,
  ]);

  // Text-mode toolbar can be scrolled; reset when returning to the 4 bg tools.
  useEffect(() => {
    if (!isTextEditing) {
      toolbarListRef.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [isTextEditing, tools.length]);

  const renderToolItem = useCallback<ListRenderItem<ToolbarToolItem>>(
    ({ item, index }) => {
      const active =
        item.key === 'bold'
          ? present.isBold
          : activeTool === item.key;
      const isLast = index === tools.length - 1;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.label}
          accessibilityState={{ selected: active }}
          onPress={() => toggleTool(item.key)}
          style={({ pressed }) => [
            styles.toolItem,
            !isLast && { marginRight: toolbarSpacing.itemGap },
            pressed && styles.toolPressed,
          ]}>
          <View
            style={[
              styles.toolIconCircle,
              active && styles.toolIconCircleActive,
            ]}>
            {item.icon}
          </View>
          <Text
            style={[styles.toolLabel, active && styles.toolLabelActive]}
            numberOfLines={1}>
            {item.label}
          </Text>
        </Pressable>
      );
    },
    [
      activeTool,
      present.isBold,
      styles,
      toggleTool,
      toolbarSpacing.itemGap,
      tools.length,
    ],
  );

  if (!quote) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Quote not found</Text>
      </View>
    );
  }

  const { appliedBackground, borderColor, textColor } = present;
  const quoteBoxBg = present.quoteBoxBackground;

  return (
    <View style={styles.container}>
      <View style={styles.canvas}>
        <QuoteEditPreview
          ref={previewRef}
          quoteText={quoteText}
          appliedBackground={appliedBackground}
          textColor={textColor}
          fontSizePx={present.fontSizePx}
          isBold={present.isBold}
          textAlign={present.textAlign}
          lineHeightPx={present.lineHeightPx}
          quoteBoxBackground={quoteBoxBg}
          quoteBoxBorderColor={present.quoteBoxBorderColor}
          quoteBoxBorderWidthPx={present.quoteBoxBorderWidthPx}
          quoteBoxCornerRadiusPercent={present.quoteBoxCornerRadiusPercent}
          quoteBoxBorderSolid={present.quoteBoxBorderSolid}
          borderColor={borderColor}
          borderWidthPx={present.borderWidthPx}
          cornerRadiusPercent={present.cornerRadiusPercent}
          isCapturing={isCapturing}
          isTextEditing={isTextEditing}
          showWatermark={showWatermark}
          onEditTextPress={handleEditTextPress}
          onHideWatermark={() => {
            void logRemoveWatermark(editAnalytics(), 'dismiss_tap');
            setWatermarkModalVisible(true);
          }}
          onPreviewWidth={onPreviewLayout}
        />
      </View>

      <RemoveWatermarkModal
        visible={watermarkModalVisible}
        onClose={() => setWatermarkModalVisible(false)}
        onWatchAd={() => {
          setShowWatermark(false);
          setWatermarkModalVisible(false);
          void logRemoveWatermark(editAnalytics(), 'reward_success');
        }}
      />

      <DiscardConfirmModal
        visible={discardModalVisible}
        onCancel={handleDiscardCancel}
        onConfirm={handleDiscardConfirm}
      />

      <View
        style={[
          styles.toolbar,
          {
            width: windowWidth,
            paddingBottom: layout.toolbarPaddingBottom + insets.bottom,
          },
        ]}>
        <FlatList
          key={isTextEditing ? 'text-tools' : 'card-tools'}
          ref={toolbarListRef}
          horizontal
          data={tools}
          keyExtractor={item => item.key}
          renderItem={renderToolItem}
          extraData={`${activeTool}:${present.isBold}:${present.textAlign}`}
          style={{ width: windowWidth }}
          contentContainerStyle={{
            paddingHorizontal: toolbarSpacing.edgeInset,
          }}
          showsHorizontalScrollIndicator={false}
          bounces={tools.length > 4}
          scrollEnabled={tools.length > 4}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          overScrollMode="always"
          initialNumToRender={9}
          windowSize={5}
        />
      </View>

      <BackgroundSheet
        visible={activeTool === 'background'}
        colorOnly={isTextEditing}
        activeTab={
          isTextEditing
            ? 'color'
            : present.sheetBackgroundTab
        }
        onTabChange={tab =>
          setHistory(current => ({
            ...current,
            present: isTextEditing
              ? { ...current.present, quoteBoxSheetBackgroundTab: 'color' }
              : { ...current.present, sheetBackgroundTab: tab },
          }))
        }
        selectedColor={
          isTextEditing
            ? present.quoteBoxBackgroundColor
            : present.backgroundColor
        }
        onSelectColor={handleSelectColor}
        selectedGradientId={
          isTextEditing
            ? null
            : appliedBackground.kind === 'gradient'
              ? appliedBackground.preset.id
              : null
        }
        onSelectGradient={handleSelectGradient}
        selectedImageId={
          isTextEditing
            ? null
            : appliedBackground.kind === 'image'
              ? appliedBackground.preset.id
              : null
        }
        onSelectImage={handleSelectImage}
        onClose={closeSheet}
      />
      <TextColorSheet
        visible={activeTool === 'textColor'}
        selectedColor={textColor}
        onSelectColor={color => {
          commitSnapshot(prev => ({
            ...prev,
            textColor: color,
          }));
        }}
        onClose={closeSheet}
      />
      <EditSliderSheet
        visible={activeTool === 'textSize'}
        title={strings.quoteEdit.textSize}
        value={present.fontSizePx}
        minimumValue={layout.minFontSizePx}
        maximumValue={layout.maxFontSizePx}
        step={1}
        formatValue={v => `${Math.round(v)}px`}
        onSlidingStart={() => setSliderLive(true)}
        onValueChange={value => {
          // Size alone used to leave committed lineHeight stuck, so spacing
          // looked tighter when growing and looser when shrinking mid-drag.
          const multiplier =
            present.fontSizePx > 0
              ? Math.round(
                  (present.lineHeightPx / present.fontSizePx) * 10,
                ) / 10
              : layout.defaultLineHeightMultiplier;
          liveEditPreviewStore.setFontSizeWithLineHeight(
            value,
            Math.round(value * multiplier),
          );
        }}
        onSlidingComplete={value => {
          const nextFontSize = Math.round(value);
          const multiplier =
            present.fontSizePx > 0
              ? Math.round(
                  (present.lineHeightPx / present.fontSizePx) * 10,
                ) / 10
              : layout.defaultLineHeightMultiplier;
          commitCoalesced(
            {
              fontSizePx: nextFontSize,
              lineHeightPx: Math.round(nextFontSize * multiplier),
            },
            ['fontSizePx', 'lineHeightPx'],
          );
          liveEditPreviewStore.clear();
          setSliderLive(false);
        }}
        onClose={closeSheet}
      />
      <EditSliderSheet
        visible={activeTool === 'lineSpacing'}
        title={strings.quoteEdit.lineSpacing}
        value={
          present.fontSizePx > 0
            ? Math.round(
                (present.lineHeightPx / present.fontSizePx) * 10,
              ) / 10
            : layout.defaultLineHeightMultiplier
        }
        minimumValue={layout.minLineHeightMultiplier}
        maximumValue={layout.maxLineHeightMultiplier}
        step={0.1}
        formatValue={v => (Math.round(v * 10) / 10).toFixed(1)}
        onSlidingStart={() => setSliderLive(true)}
        onValueChange={multiplier => {
          liveEditPreviewStore.setLineHeightPx(
            Math.round(multiplier * present.fontSizePx),
          );
        }}
        onSlidingComplete={multiplier => {
          commitCoalesced(
            {
              lineHeightPx: Math.round(multiplier * present.fontSizePx),
            },
            ['lineHeightPx'],
          );
          liveEditPreviewStore.clear();
          setSliderLive(false);
        }}
        onClose={closeSheet}
      />
      <BorderColorSheet
        visible={activeTool === 'borderColor'}
        selectedColor={
          isTextEditing ? present.quoteBoxBorderColor : borderColor
        }
        onSelectColor={color => {
          if (isTextEditing) {
            commitSnapshot(prev => ({
              ...prev,
              quoteBoxBorderColor: color,
              quoteBoxBorderWidthPx:
                prev.quoteBoxBorderWidthPx === 0
                  ? 2
                  : prev.quoteBoxBorderWidthPx,
              quoteBoxBorderSolid: true,
            }));
            return;
          }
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
        value={
          isTextEditing
            ? present.quoteBoxBorderWidthPx
            : present.borderWidthPx
        }
        minimumValue={0}
        maximumValue={layout.maxBorderWidthPx}
        step={1}
        formatValue={v => `${Math.round(v)}px`}
        onSlidingStart={() => setSliderLive(true)}
        onValueChange={
          isTextEditing
            ? liveEditPreviewStore.setQuoteBoxBorderWidthPx
            : liveEditPreviewStore.setBorderWidthPx
        }
        onSlidingComplete={value => {
          if (isTextEditing) {
            commitCoalesced(
              {
                quoteBoxBorderWidthPx: Math.round(value),
                quoteBoxBorderSolid: true,
              },
              ['quoteBoxBorderWidthPx', 'quoteBoxBorderSolid'],
            );
          } else {
            commitCoalesced({ borderWidthPx: Math.round(value) }, [
              'borderWidthPx',
            ]);
          }
          liveEditPreviewStore.clear();
          setSliderLive(false);
        }}
        onClose={closeSheet}
      />
      <EditSliderSheet
        visible={activeTool === 'cornerThickness'}
        title={strings.quoteEdit.cornerThickness}
        value={
          isTextEditing
            ? present.quoteBoxCornerRadiusPercent
            : present.cornerRadiusPercent
        }
        minimumValue={0}
        maximumValue={100}
        step={1}
        formatValue={v => `${Math.round(v)}%`}
        onSlidingStart={() => setSliderLive(true)}
        onValueChange={
          isTextEditing
            ? liveEditPreviewStore.setQuoteBoxCornerRadiusPercent
            : liveEditPreviewStore.setCornerRadiusPercent
        }
        onSlidingComplete={value => {
          if (isTextEditing) {
            commitCoalesced(
              { quoteBoxCornerRadiusPercent: Math.round(value) },
              ['quoteBoxCornerRadiusPercent'],
            );
          } else {
            commitCoalesced({ cornerRadiusPercent: Math.round(value) }, [
              'cornerRadiusPercent',
            ]);
          }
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
      width: '100%',
      zIndex: 20,
      elevation: 8,
      backgroundColor: isDark ? 'rgba(17, 17, 17, 1)' : t.colors.surface,
      borderTopWidth: 1,
      borderTopColor: isDark
        ? 'rgba(102, 102, 102, 1)'
        : layout.toolbarBorderColor,
      paddingTop: layout.toolbarPaddingTop,
    },
    toolbarContent: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    toolItem: {
      width: layout.toolbarItemWidth,
      minHeight: layout.toolbarItemHeight,
      alignItems: 'center',
      gap: layout.toolbarItemGap,
      flexShrink: 0,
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

