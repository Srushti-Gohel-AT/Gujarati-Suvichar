import type { StackScreenProps } from '@react-navigation/stack';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { getQuotesBySubcategoryId } from '../data/categoryQuotes';
import { strings } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { createThemedStyles, useTheme } from '../theme';

type Props = StackScreenProps<RootStackParamList, 'CategoryQuotes'>;

export function CategoryQuotesScreen({ route }: Props) {
  const { subcategoryId, subcategoryName } = route.params;
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);

  const quotes = useMemo(
    () => getQuotesBySubcategoryId(subcategoryId),
    [subcategoryId],
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {quotes.length === 0 ? (
        <View style={styles.emptyRow}>
          <Text style={styles.emptyText}>
            {strings.screens.categoryQuotes.empty}
          </Text>
        </View>
      ) : (
        <View style={styles.cardList}>
          {quotes.map((quote, index) => (
            <PopularQuoteCard
              key={quote.id}
              quote={quote}
              analyticsScreen="category_quotes"
              analyticsCategory={subcategoryName}
              backgroundColor={
                theme.components.homePopularQuote.cardBackgrounds[
                  index %
                    theme.components.homePopularQuote.cardBackgrounds.length
                ]
              }
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const popular = theme.components.homePopularQuote;
  const categories = theme.components.homeCategories;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    content: {
      paddingTop: popular.sectionTopPadding,
      paddingBottom: t.components.categoryGrid.paddingBottom,
      flexGrow: 1,
    },
    cardList: {
      paddingHorizontal: categories.sectionHorizontalPadding,
      gap: popular.cardGap,
    },
    emptyRow: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: t.spacing.lg,
      paddingTop: t.spacing.xxl,
    },
    emptyText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
      textAlign: 'center',
    },
  }));
}
