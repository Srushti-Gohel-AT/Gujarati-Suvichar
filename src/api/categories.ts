import type { ImageSourcePropType } from 'react-native';

export type Subcategory = {
  id: string;
  subcategoryName: string;
  image?: ImageSourcePropType;
  /** Pre-blurred variant of `image`, used for the Android grid card overlay. */
  blurImage?: ImageSourcePropType;
};

export type Category = {
  id: string;
  categoryName: string;
  image?: ImageSourcePropType;
  /** Pre-blurred variant of `image`, used for the Android grid card overlay. */
  blurImage?: ImageSourcePropType;
  subcategory?: Subcategory[];
};

/** Home strip only shows categories that have a cover image. */
export function getHomeCategories(categories: Category[]): Category[] {
  return categories.filter(category => Boolean(category.image));
}

export function getSubcategoriesByCategoryId(
  categories: Category[],
  categoryId: string | number,
): Subcategory[] {
  const category = categories.find(
    item => String(item.id) === String(categoryId),
  );
  return category?.subcategory ?? [];
}

export function getSubcategoryById(
  categories: Category[],
  subcategoryId: string,
): Subcategory | undefined {
  for (const category of categories) {
    const match = category.subcategory?.find(
      item => String(item.id) === String(subcategoryId),
    );
    if (match) {
      return match;
    }
  }
  return undefined;
}
