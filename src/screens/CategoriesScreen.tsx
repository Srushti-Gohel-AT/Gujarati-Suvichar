import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  CategoryImageGrid,
  type CategoryGridItem,
} from '../components/CategoryImageGrid';
import { CategoryGridSkeleton } from '../components/CategoryGridSkeleton';
import { SearchBar } from '../components/SearchBar';
import { useCategories } from '../context/CategoriesContext';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';

export function CategoriesScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const { categories, status, refetch } = useCategories();

  const [query, setQuery] = useState('');

  const filteredItems = useMemo((): CategoryGridItem[] => {
    const normalized = query.trim().toLowerCase();
    const source = normalized
      ? categories.filter(category =>
          category.categoryName.toLowerCase().includes(normalized),
        )
      : categories;

    return source.map(category => ({
      id: String(category.id),
      title: category.categoryName,
      imageSource: category.image,
      blurImageSource: category.blurImage,
    }));
  }, [categories, query]);

  const openSubcategories = useCallback((item: CategoryGridItem) => {
    navigateToRootScreen('Subcategories', {
      categoryId: item.id,
      categoryName: item.title,
    });
  }, []);

  const emptyMessage =
    categories.length === 0
      ? strings.screens.categories.empty
      : strings.screens.categories.filterEmpty;

  return (
    <View style={styles.container}>
      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder={strings.screens.categories.searchPlaceholder}
      />

      {status === 'loading' ? (
        <CategoryGridSkeleton count={8} />
      ) : status === 'error' ? (
        <View style={styles.stateCenter}>
          <Text style={styles.stateText}>
            {strings.screens.categories.loadError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refetch}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryText}>
              {strings.screens.categories.retry}
            </Text>
          </Pressable>
        </View>
      ) : (
        <CategoryImageGrid
          data={filteredItems}
          onItemPress={openSubcategories}
          contentContainerStyle={styles.gridContent}
          ListEmptyComponent={
            <View style={styles.emptyRow}>
              <Text style={styles.stateText}>{emptyMessage}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    gridContent: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
    },
    emptyRow: {
      paddingTop: t.spacing.xxl,
      alignItems: 'center',
    },
    stateCenter: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: t.spacing.xl,
      gap: t.spacing.md,
    },
    stateText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
      textAlign: 'center',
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
  }));
}
