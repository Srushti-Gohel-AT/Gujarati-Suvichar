import { useCallback, useMemo, useState, type ReactElement } from 'react';
import {
  FlatList,
  type ImageSourcePropType,
  type ListRenderItem,
  type StyleProp,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { createThemedStyles, useTheme } from '../theme';
import { CategoryGridCard } from './CategoryGridCard';

export type CategoryGridItem = {
  id: string;
  title: string;
  imageSource?: ImageSourcePropType;
  /** Pre-blurred variant of imageSource, used for the Android overlay. */
  blurImageSource?: ImageSourcePropType;
};

type CategoryImageGridProps = {
  data: CategoryGridItem[];
  onItemPress?: (item: CategoryGridItem) => void;
  contentContainerStyle?: StyleProp<ViewStyle>;
  ListEmptyComponent?: ReactElement | null;
  ListHeaderComponent?: ReactElement | null;
};

type GridRowItem = CategoryGridItem | { id: string; spacer: true };

function isSpacer(item: GridRowItem): item is { id: string; spacer: true } {
  return 'spacer' in item && item.spacer;
}

export function CategoryImageGrid({
  data,
  onItemPress,
  contentContainerStyle,
  ListEmptyComponent,
  ListHeaderComponent,
}: CategoryImageGridProps) {
  const { theme } = useTheme();
  const { categoryGrid } = theme.components;
  const styles = useMemo(() => createGridStyles(theme), [theme]);

  // Seed with a same-formula estimate so the Android blur duplicate has a size
  // to render from the very first frame (no flash of an un-blurred bar while
  // waiting for onLayout). Real onLayout measurements below correct this to the
  // exact box Yoga actually rendered, in case this estimate is ever off.
  const { width: windowWidth } = useWindowDimensions();
  const estimatedColumnWidth =
    (windowWidth - categoryGrid.horizontalPadding * 2 - categoryGrid.gap) / 2;
  const [cardSize, setCardSize] = useState(() => ({
    width: estimatedColumnWidth,
    height: estimatedColumnWidth / categoryGrid.cardAspectRatio,
  }));

  const handleCardMeasured = useCallback((width: number, height: number) => {
    setCardSize(prev =>
      Math.abs(prev.width - width) > 0.5 || Math.abs(prev.height - height) > 0.5
        ? { width, height }
        : prev,
    );
  }, []);

  const gridData = useMemo((): GridRowItem[] => {
    if (data.length > 0 && data.length % 2 === 1) {
      return [...data, { id: '__category-grid-spacer__', spacer: true }];
    }
    return data;
  }, [data]);

  const renderItem: ListRenderItem<GridRowItem> = useCallback(
    ({ item }) => {
      if (isSpacer(item)) {
        return <View style={styles.cell} />;
      }

      return (
        <View style={styles.cell}>
          <CategoryGridCard
            title={item.title}
            imageSource={item.imageSource}
            blurImageSource={item.blurImageSource}
            onPress={onItemPress ? () => onItemPress(item) : undefined}
            cardWidth={cardSize.width}
            cardHeight={cardSize.height}
            onMeasureSize={handleCardMeasured}
          />
        </View>
      );
    },
    [cardSize, handleCardMeasured, onItemPress, styles.cell],
  );

  return (
    <FlatList
      data={gridData}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      numColumns={2}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      columnWrapperStyle={[styles.row, { gap: categoryGrid.gap }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingHorizontal: categoryGrid.horizontalPadding,
          paddingBottom: categoryGrid.paddingBottom,
          rowGap: categoryGrid.gap,
        },
        contentContainerStyle,
      ]}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={ListEmptyComponent}
      // Forcing the whole (short) list to render in one synchronous batch
      // (initialNumToRender/maxToRenderPerBatch/windowSize = length) fought the
      // screen's push-transition animation for frames, so that's gone — default
      // batching already covers a handful of rows just fine. Keep only
      // removeClippedSubviews={false}: that's what actually stops Android from
      // tearing down/rebuilding a card's native view (and its BlurView) when it
      // scrolls out of the clipped area.
      removeClippedSubviews={false}
    />
  );
}

function createGridStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return createThemedStyles(theme, t => ({
    content: {
      flexGrow: 1,
      backgroundColor: t.colors.surface,
    },
    row: {
      flexDirection: 'row',
    },
    cell: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
  }));
}
