export type RootStackParamList = {
  Main: undefined;
  LikedQuotes: undefined;
  QuoteCardEdit: {
    quoteId: string;
    /** Raw quote text when opened from a live API post (not mock data). */
    quoteText?: string;
    backgroundColor?: string;
    /** Analytics: source screen that opened edit. */
    analyticsScreen?: 'home' | 'category_quotes' | 'favorites';
    /** Analytics: category / subcategory label when known. */
    analyticsCategory?: string;
  };
  Subcategories: {
    categoryId: string;
    categoryName: string;
  };
  CategoryQuotes: {
    subcategoryId: string;
    subcategoryName: string;
  };
};

export type TabParamList = {
  Home: undefined;
  Categories: undefined;
  Posts: undefined;
  Settings: undefined;
};
