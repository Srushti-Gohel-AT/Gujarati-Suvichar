/**
 * Stable card backgrounds: first time a quote is shown it gets a color;
 * the same id keeps that color on Home / search / favorites.
 * Within a list, consecutive cards avoid the same color when possible.
 */

const colorByPostId = new Map<string, string>();

function nextColor(
  backgrounds: readonly string[],
  preferredIndex: number,
  previousColor?: string,
): string {
  if (backgrounds.length === 0) {
    return '#CC2E49';
  }

  let index =
    ((preferredIndex % backgrounds.length) + backgrounds.length) %
    backgrounds.length;
  if (
    previousColor != null &&
    backgrounds.length > 1 &&
    backgrounds[index] === previousColor
  ) {
    index = (index + 1) % backgrounds.length;
  }
  return backgrounds[index] ?? backgrounds[0];
}

function stableIndexForId(id: string, length: number): number {
  const asNumber = Number(id);
  if (Number.isFinite(asNumber) && String(asNumber) === id.trim()) {
    return Math.abs(Math.trunc(asNumber)) % length;
  }

  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % length;
}

/** Color for one quote id (uses cache when already assigned). */
export function quoteCardBackgroundForId(
  id: string,
  backgrounds: readonly string[],
): string {
  const cached = colorByPostId.get(id);
  if (cached) {
    return cached;
  }
  const color = nextColor(
    backgrounds,
    stableIndexForId(id, Math.max(backgrounds.length, 1)),
  );
  colorByPostId.set(id, color);
  return color;
}

/**
 * Assigns colors for a visible list so neighbors don't share a color.
 * New ids prefer list index (cycles the palette); cached ids keep their color
 * unless that would match the previous card, then they step to the next.
 */
export function assignQuoteCardBackgrounds(
  ids: readonly string[],
  backgrounds: readonly string[],
): ReadonlyMap<string, string> {
  const result = new Map<string, string>();
  let previousColor: string | undefined;

  ids.forEach((id, index) => {
    const cached = colorByPostId.get(id);
    let color: string;

    if (!cached) {
      color = nextColor(backgrounds, index, previousColor);
      colorByPostId.set(id, color);
    } else if (previousColor === cached && backgrounds.length > 1) {
      const currentIndex = backgrounds.indexOf(cached);
      color = nextColor(
        backgrounds,
        currentIndex >= 0 ? currentIndex + 1 : index + 1,
        previousColor,
      );
      colorByPostId.set(id, color);
    } else {
      color = cached;
    }

    result.set(id, color);
    previousColor = color;
  });

  return result;
}
