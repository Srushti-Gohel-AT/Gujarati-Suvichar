import { useCallback, useMemo } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { getHomeCategories, type Category } from '../api/categories';
import type { QuotePost } from '../api/posts';
import { HomeCategoriesSkeleton } from '../components/HomeCategoriesSkeleton';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { ReferralBanner } from '../components/ReferralBanner';
import { useCategories } from '../context/CategoriesContext';
import { POPULAR_QUOTES } from '../data/popularQuotes';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';

export function HomeScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const popular = theme.components.homePopularQuote;
  const cardBackgrounds = popular.cardBackgrounds;
  const { categories: allCategories, status: categoriesStatus } =
    useCategories();

  const categories = useMemo(
    () => getHomeCategories(allCategories),
    [allCategories],
  );

  const openSubcategories = useCallback((category: Category) => {
    navigateToRootScreen('Subcategories', {
      categoryId: String(category.id),
      categoryName: category.categoryName,
    });
  }, []);

  const keyExtractor = useCallback((item: QuotePost) => item.id, []);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<QuotePost>) => (
      <View style={styles.popularCardWrap}>
        {index > 0 && index % 6 === 0 ? (
          <View style={styles.referralWrap}>
            <ReferralBanner variantIndex={Math.floor(index / 6) - 1} />
          </View>
        ) : null}
        <PopularQuoteCard
          quote={item}
          analyticsScreen="home"
          analyticsCategory="popular"
          backgroundColor={cardBackgrounds[index % cardBackgrounds.length]}
        />
      </View>
    ),
    [cardBackgrounds, styles],
  );

  const categoriesContent = useMemo(() => {
    if (categoriesStatus === 'loading') {
      return <HomeCategoriesSkeleton />;
    }

    if (categoriesStatus === 'error') {
      return (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>
            {strings.screens.home.categoriesError}
          </Text>
        </View>
      );
    }

    if (categories.length === 0) {
      return (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>
            {strings.screens.home.categoriesEmpty}
          </Text>
        </View>
      );
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.listContainer}
        contentContainerStyle={styles.listContent}
        nestedScrollEnabled
        directionalLockEnabled>
        {categories.map(item => {
          if (!item.image) {
            return null;
          }

          return (
            <Pressable
              key={String(item.id)}
              accessibilityRole="button"
              accessibilityLabel={item.categoryName}
              onPress={() => openSubcategories(item)}
              style={({ pressed }) => [
                styles.categoryItem,
                pressed && styles.categoryItemPressed,
              ]}>
              <Image
                source={item.image}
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
    );
  }, [categories, categoriesStatus, openSubcategories, styles]);

  const listHeader = useMemo(
    () => (
      <View>
        <View style={styles.categoriesSection}>
          <Text style={styles.sectionTitle}>
            {strings.screens.home.categoriesTitle}
          </Text>
          {categoriesContent}
        </View>

        <Text style={styles.popularSectionTitle}>
          {strings.screens.home.popularTitle}
        </Text>
      </View>
    ),
    [categoriesContent, styles],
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
      paddingHorizontal: categories.sectionHorizontalPadding,
      paddingBottom: popular.cardGap,
    },
    referralWrap: {
      marginBottom: popular.cardGap,
    },
  }));
}
