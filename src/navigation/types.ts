export type RootStackParamList = {
  Main: undefined;
  LikedQuotes: undefined;
  QuoteCardEdit: { quoteId: string; backgroundColor?: string };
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
