import type { ImageSourcePropType, ImageURISource } from 'react-native';
import { Image } from 'react-native';

const warmedCoverUris = new Set<string>();

export function isUriSource(
  source: ImageSourcePropType | undefined,
): source is ImageURISource {
  return (
    typeof source === 'object' &&
    source !== null &&
    !Array.isArray(source) &&
    typeof (source as ImageURISource).uri === 'string'
  );
}

export function getImageUri(
  source: ImageSourcePropType | undefined,
): string | undefined {
  return isUriSource(source) ? source.uri : undefined;
}

export function markCategoryCoverWarmed(uri: string | undefined): void {
  if (uri) {
    warmedCoverUris.add(uri);
  }
}

export function isCategoryCoverWarmed(uri: string | undefined): boolean {
  return Boolean(uri && warmedCoverUris.has(uri));
}

/** Prefetch category cover URIs so cards leave the skeleton sooner. */
export function prefetchCategoryOverlayImages(
  sources: Array<ImageSourcePropType | undefined>,
): void {
  for (const source of sources) {
    const uri = getImageUri(source);
    if (!uri) {
      continue;
    }
    Image.prefetch(uri).catch(() => {});
  }
}
