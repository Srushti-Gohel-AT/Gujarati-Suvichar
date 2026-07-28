import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import {
  fetchCategories,
  getHomeCategories,
  type Category,
} from '../api/categories';
import type { QuotePost } from '../api/posts';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { POPULAR_QUOTES } from '../data/popularQuotes';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';

export function HomeScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const popular = theme.components.homePopularQuote;
  const cardBackgrounds = popular.cardBackgrounds;
  const itemStride = popular.cardHeight + popular.cardGap;

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const data = await fetchCategories();
      setCategories(getHomeCategories(data));
    } catch {
      setCategoriesError(strings.screens.home.categoriesError);
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const keyExtractor = useCallback((item: QuotePost) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<QuotePost> | null | undefined, index: number) => ({
      length: itemStride,
      offset: itemStride * index,
      index,
    }),
    [itemStride],
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<QuotePost>) => (
      <View style={styles.popularCardWrap}>
        <PopularQuoteCard
          quote={item}
          backgroundColor={cardBackgrounds[index % cardBackgrounds.length]}
        />
      </View>
    ),
    [cardBackgrounds, styles],
  );

  const listHeader = useMemo(
    () => (
      <View>
        <View style={styles.categoriesSection}>
          <Text style={styles.sectionTitle}>
            {strings.screens.home.categoriesTitle}
          </Text>

          {categoriesLoading ? (
            <View style={styles.stateRow}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : categoriesError ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void loadCategories()}
              style={styles.stateRow}>
              <Text style={styles.stateText}>{categoriesError}</Text>
            </Pressable>
          ) : categories.length === 0 ? (
            <View style={styles.stateRow}>
              <Text style={styles.stateText}>
                {strings.screens.home.categoriesEmpty}
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.listContainer}
              contentContainerStyle={styles.listContent}
              nestedScrollEnabled
              directionalLockEnabled>
              {categories.map(item => {
                const imageUrl = item.image?.imageUrl;
                if (!imageUrl) {
                  return null;
                }

                return (
                  <Pressable
                    key={String(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={item.categoryName}
                    style={({ pressed }) => [
                      styles.categoryItem,
                      pressed && styles.categoryItemPressed,
                    ]}>
                    <Image
                      source={{ uri: imageUrl }}
                      style={styles.categoryImage}
                      resizeMode="cover"
                    />
                    <Text style={styles.categoryLabel} numberOfLines={2}>
                      {item.categoryName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        <Text style={styles.popularSectionTitle}>
          {strings.screens.home.popularTitle}
        </Text>
      </View>
    ),
    [
      categories,
      categoriesError,
      categoriesLoading,
      loadCategories,
      styles,
      theme.colors.primary,
    ],
  );

  return (
    <FlatList
      style={styles.container}
      data={POPULAR_QUOTES}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={listHeader}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      getItemLayout={getItemLayout}
      // Small fixed list: keep rows mounted so Android doesn't recycle mid-fling.
      initialNumToRender={POPULAR_QUOTES.length}
      maxToRenderPerBatch={POPULAR_QUOTES.length}
      windowSize={POPULAR_QUOTES.length + 2}
      removeClippedSubviews={false}
      nestedScrollEnabled
      overScrollMode="never"
      scrollEventThrottle={16}
    />
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const categories = theme.components.homeCategories;
  const popular = theme.components.homePopularQuote;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    content: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
    },
    categoriesSection: {
      paddingTop: categories.sectionTopPadding,
    },
    sectionTitle: {
      ...t.typography.sectionTitle,
      color: t.colors.textPrimary,
      paddingHorizontal: categories.sectionHorizontalPadding,
      marginBottom: categories.titleToListGap,
    },
    listContainer: {
      height: categories.containerHeight,
      paddingLeft: categories.sectionHorizontalPadding,
    },
    listContent: {
      gap: categories.itemGap,
      alignItems: 'flex-start',
      paddingRight: categories.sectionHorizontalPadding,
    },
    categoryItem: {
      width: categories.imageSize,
      height: categories.containerHeight,
      alignItems: 'center',
      gap: categories.labelMarginTop,
    },
    categoryItemPressed: {
      opacity: 0.75,
    },
    categoryImage: {
      width: categories.imageSize,
      height: categories.imageSize,
      borderRadius: categories.imageRadius,
      backgroundColor: t.colors.borderLight,
    },
    categoryLabel: {
      ...t.typography.categoryLabel,
      color: t.colors.textPrimary,
      maxWidth: categories.labelMaxWidth,
      textAlign: 'center',
    },
    stateRow: {
      height: categories.containerHeight,
      paddingHorizontal: categories.sectionHorizontalPadding,
      justifyContent: 'center',
      alignItems: 'flex-start',
    },
    stateText: {
      ...t.typography.bodySmall,
      color: t.colors.textSecondary,
    },
    popularSectionTitle: {
      ...t.typography.sectionTitle,
      color: t.colors.textPrimary,
      paddingHorizontal: categories.sectionHorizontalPadding,
      marginTop: popular.sectionTopPadding,
      marginBottom: popular.titleToCardGap,
    },
    popularCardWrap: {
      height: popular.cardHeight + popular.cardGap,
      paddingHorizontal: categories.sectionHorizontalPadding,
      paddingBottom: popular.cardGap,
    },
  }));
}
