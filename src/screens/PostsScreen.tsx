import { useCallback, useMemo, type ReactNode } from 'react';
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
import { HomeCategoriesSkeleton } from '../components/HomeCategoriesSkeleton';
import { PostFeedCard } from '../components/PostFeedCard';
import { ReferralBanner } from '../components/ReferralBanner';
import { useCategories } from '../context/CategoriesContext';
import { POST_FEED_DATA, type PostFeedItem } from '../data/postFeed';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';

export function PostsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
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

  const keyExtractor = useCallback((item: PostFeedItem) => item.id, []);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<PostFeedItem>) => (
      <View style={styles.cardWrap}>
        {index > 0 && index % 6 === 0 ? (
          <View style={styles.referralWrap}>
            <ReferralBanner variantIndex={Math.floor(index / 6) - 1} />
          </View>
        ) : null}
        <PostFeedCard
          post={item}
          analyticsScreen="feed"
          analyticsCategory="feed"
        />
      </View>
    ),
    [styles],
  );

  const listHeader = useMemo(() => {
    let categoriesContent: ReactNode;

    if (categoriesStatus === 'loading') {
      categoriesContent = <HomeCategoriesSkeleton />;
    } else if (categoriesStatus === 'error') {
      categoriesContent = (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>
            {strings.screens.home.categoriesError}
          </Text>
        </View>
      );
    } else if (categories.length === 0) {
      categoriesContent = (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>
            {strings.screens.home.categoriesEmpty}
          </Text>
        </View>
      );
    } else {
      categoriesContent = (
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
    }

    return <View style={styles.categoriesSection}>{categoriesContent}</View>;
  }, [categories, categoriesStatus, openSubcategories, styles]);

  return (
    <FlatList
      style={styles.container}
      data={POST_FEED_DATA}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={listHeader}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      // Match Home: keep rows mounted so Android doesn't recycle mid-fling.
      initialNumToRender={POST_FEED_DATA.length}
      maxToRenderPerBatch={POST_FEED_DATA.length}
      windowSize={POST_FEED_DATA.length + 2}
      removeClippedSubviews={false}
      nestedScrollEnabled
      overScrollMode="never"
      scrollEventThrottle={16}
    />
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const feed = theme.components.postFeed;
  const catLayout = theme.components.homeCategories;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    content: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
    },
    categoriesSection: {
      paddingTop: catLayout.sectionTopPadding,
      marginBottom: feed.gap,
    },
    listContainer: {
      height: catLayout.containerHeight,
      paddingLeft: catLayout.sectionHorizontalPadding,
    },
    listContent: {
      gap: catLayout.itemGap,
      alignItems: 'flex-start',
      paddingRight: catLayout.sectionHorizontalPadding,
    },
    categoryItem: {
      width: catLayout.imageSize,
      height: catLayout.containerHeight,
      alignItems: 'center',
      gap: catLayout.labelMarginTop,
    },
    categoryItemPressed: {
      opacity: 0.75,
    },
    categoryImage: {
      width: catLayout.imageSize,
      height: catLayout.imageSize,
      borderRadius: catLayout.imageRadius,
      backgroundColor: t.colors.borderLight,
    },
    categoryLabel: {
      ...t.typography.categoryLabel,
      color: t.colors.textPrimary,
      maxWidth: catLayout.labelMaxWidth,
      textAlign: 'center',
    },
    stateRow: {
      height: catLayout.containerHeight,
      paddingHorizontal: catLayout.sectionHorizontalPadding,
      justifyContent: 'center',
      alignItems: 'flex-start',
    },
    stateText: {
      ...t.typography.bodySmall,
      color: t.colors.textSecondary,
    },
    cardWrap: {
      paddingHorizontal: feed.horizontalPadding,
      paddingBottom: feed.gap,
    },
    referralWrap: {
      marginBottom: feed.gap,
    },
  }));
}
