import type { ImageSourcePropType } from 'react-native';
import { API_BASE_URL } from './config';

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

type ApiCategoryImage = {
  attachmentId?: number;
  imageUrl?: string;
  post_title?: string;
  post_type?: string;
};

type ApiSubcategory = {
  id: string | number;
  subcategoryName: string;
  image?: ApiCategoryImage;
};

type ApiCategory = {
  id: string | number;
  categoryName: string;
  image?: ApiCategoryImage;
  subcategory?: ApiSubcategory[];
};

type GetCategoryResponse = {
  status: number;
  ver?: string;
  message?: string;
  data?: ApiCategory[];
};

const CATEGORIES_ENDPOINT = `${API_BASE_URL}/getCategory.php`;

function toImageSource(
  image?: ApiCategoryImage,
): ImageSourcePropType | undefined {
  const url = image?.imageUrl?.trim();
  if (!url) {
    return undefined;
  }

  // Encode non-ASCII path segments (common in Gujarati asset filenames).
  return { uri: encodeURI(url) };
}

function mapSubcategory(item: ApiSubcategory): Subcategory {
  return {
    id: String(item.id),
    subcategoryName: item.subcategoryName,
    image: toImageSource(item.image),
  };
}

function mapCategory(item: ApiCategory): Category {
  return {
    id: String(item.id),
    categoryName: item.categoryName,
    image: toImageSource(item.image),
    subcategory: item.subcategory?.map(mapSubcategory),
  };
}

/** Fetches the full category tree from getCategory.php. */
export async function fetchCategories(): Promise<Category[]> {
  const response = await fetch(CATEGORIES_ENDPOINT, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Categories request failed (${response.status})`);
  }

  const payload = (await response.json()) as GetCategoryResponse;

  if (payload.status !== 1 || !Array.isArray(payload.data)) {
    throw new Error(payload.message || 'Failed to load categories');
  }

  return payload.data.map(mapCategory);
}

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
