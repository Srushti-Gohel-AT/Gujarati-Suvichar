import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getSubcategoriesByCategoryId } from '../api/categories';
import {
  CategoryImageGrid,
  type CategoryGridItem,
} from '../components/CategoryImageGrid';
import { CategoryGridSkeleton } from '../components/CategoryGridSkeleton';
import { useCategories } from '../context/CategoriesContext';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import type { RootStackParamList } from '../navigation/types';
import { createThemedStyles, useTheme } from '../theme';

type Props = StackScreenProps<RootStackParamList, 'Subcategories'>;

export function SubcategoriesScreen({ route }: Props) {
  const { categoryId } = route.params;
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const { categories, status, refetch } = useCategories();

  const subcategories = useMemo(
    () => getSubcategoriesByCategoryId(categories, categoryId),
    [categories, categoryId],
  );

  const items = useMemo(
    (): CategoryGridItem[] =>
      subcategories.map(subcategory => ({
        id: subcategory.id,
        title: subcategory.subcategoryName,
        imageSource: subcategory.image,
        blurImageSource: subcategory.blurImage,
      })),
    [subcategories],
  );

  const onSubcategoryPress = useCallback((item: CategoryGridItem) => {
    navigateToRootScreen('CategoryQuotes', {
      subcategoryId: item.id,
      subcategoryName: item.title,
    });
  }, []);

  if (status === 'loading') {
    return <CategoryGridSkeleton count={6} />;
  }

  if (status === 'error') {
    return (
      <View style={styles.container}>
        <View style={styles.stateCenter}>
          <Text style={styles.stateText}>
            {strings.screens.subcategories.loadError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refetch}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryText}>
              {strings.screens.subcategories.retry}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CategoryImageGrid
        data={items}
        onItemPress={onSubcategoryPress}
        contentContainerStyle={styles.gridContent}
        ListEmptyComponent={
          <View style={styles.emptyRow}>
            <Text style={styles.stateText}>
              {strings.screens.subcategories.empty}
            </Text>
          </View>
        }
      />
    </View>
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { categoryGrid } = theme.components;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    gridContent: {
      paddingTop: categoryGrid.sectionTopPadding,
      paddingBottom: categoryGrid.paddingBottom,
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
