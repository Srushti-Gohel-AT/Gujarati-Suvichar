import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useMemo } from 'react';
import { Text, View } from 'react-native';
import { getSubcategoriesByCategoryId } from '../api/categories';
import {
  CategoryImageGrid,
  type CategoryGridItem,
} from '../components/CategoryImageGrid';
import { CATEGORIES } from '../data/categories';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import type { RootStackParamList } from '../navigation/types';
import { createThemedStyles, useTheme } from '../theme';

type Props = StackScreenProps<RootStackParamList, 'Subcategories'>;

export function SubcategoriesScreen({ route }: Props) {
  const { categoryId } = route.params;
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);

  const subcategories = useMemo(
    () => getSubcategoriesByCategoryId(CATEGORIES, categoryId),
    [categoryId],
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
    stateText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
      textAlign: 'center',
    },
  }));
}
