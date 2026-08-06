import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { getHomeCategories, type Category } from '../api/categories';
import { ALL_POSTS_CATEGORY_ID, type QuotePost } from '../api/posts';
import { HomeCategoriesSkeleton } from '../components/HomeCategoriesSkeleton';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { PopularQuotesSkeleton } from '../components/PopularQuotesSkeleton';
import { ReferralBanner } from '../components/ReferralBanner';
import { useCategories } from '../context/CategoriesContext';
import { usePostsQuery } from '../hooks/usePostsQuery';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';
import { assignQuoteCardBackgrounds } from '../utils/quoteCardBackground';

export function HomeScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const popular = theme.components.homePopularQuote;
  const cardBackgrounds = popular.cardBackgrounds;
  const { categories: allCategories, status: categoriesStatus } =
    useCategories();
  const {
    posts,
    status: postsStatus,
    refetch: refetchPosts,
    refreshing,
    loadMore,
    loadingMore,
    hasMore,
  } = usePostsQuery(ALL_POSTS_CATEGORY_ID);

  const categories = useMemo(
    () => getHomeCategories(allCategories),
    [allCategories],
  );

  const cardBackgroundById = useMemo(
    () =>
      assignQuoteCardBackgrounds(
        posts.map(post => post.id),
        cardBackgrounds,
      ),
    [posts, cardBackgrounds],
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
          backgroundColor={
            cardBackgroundById.get(item.id) ?? cardBackgrounds[0]
          }
        />
      </View>
    ),
    [cardBackgroundById, cardBackgrounds, styles],
  );

  const onEndReached = useCallback(() => {
    if (hasMore && !loadingMore) {
      loadMore();
    }
  }, [hasMore, loadMore, loadingMore]);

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

  const listEmpty = useMemo(() => {
    if (postsStatus === 'loading') {
      return <PopularQuotesSkeleton count={3} />;
    }

    if (postsStatus === 'error') {
      return (
        <View style={styles.postsState}>
          <Text style={styles.postsStateText}>
            {strings.screens.home.postsError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refetchPosts}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryText}>{strings.screens.home.retry}</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.postsState}>
        <Text style={styles.postsStateText}>
          {strings.screens.home.postsEmpty}
        </Text>
      </View>
    );
  }, [postsStatus, refetchPosts, styles]);

  const listFooter = useMemo(() => {
    if (!loadingMore) {
      return <View style={styles.footerSpacer} />;
    }
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }, [loadingMore, styles, theme.colors.primary]);

  return (
    <FlashList
      style={styles.container}
      data={postsStatus === 'success' ? posts : []}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={listEmpty}
      ListFooterComponent={listFooter}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      drawDistance={400}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refetchPosts}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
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
      flexGrow: 1,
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
    postsState: {
      paddingHorizontal: categories.sectionHorizontalPadding,
      paddingTop: t.spacing.lg,
      alignItems: 'flex-start',
      gap: t.spacing.md,
    },
    postsStateText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
    },
    retryButton: {
      paddingHorizontal: t.spacing.lg,
      paddingVertical: t.spacing.sm,
      borderRadius: t.radii.md,
      backgroundColor: t.colors.primary,
    },
    retryButtonPressed: {
      opacity: 0.8,
    },
    retryText: {
      ...t.typography.body,
      color: t.colors.onPrimary,
      fontWeight: '600',
    },
    footerSpacer: {
      height: t.spacing.sm,
    },
    footerLoading: {
      paddingVertical: t.spacing.lg,
      alignItems: 'center',
    },
  }));
}
