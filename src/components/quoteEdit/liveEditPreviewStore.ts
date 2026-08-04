import { useSyncExternalStore } from 'react';

export type LiveEditPreviewState = {
  borderWidthPx: number | null;
  cornerRadiusPercent: number | null;
  fontSizePx: number | null;
  lineHeightPx: number | null;
  quoteBoxBorderWidthPx: number | null;
  quoteBoxCornerRadiusPercent: number | null;
};

let state: LiveEditPreviewState = {
  borderWidthPx: null,
  cornerRadiusPercent: null,
  fontSizePx: null,
  lineHeightPx: null,
  quoteBoxBorderWidthPx: null,
  quoteBoxCornerRadiusPercent: null,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

/**
 * Live slider values that update the quote preview without re-rendering
 * the edit screen / bottom sheet (those re-renders make the slider feel laggy).
 */
export const liveEditPreviewStore = {
  subscribe,
  getSnapshot,
  setBorderWidthPx(value: number | null) {
    if (state.borderWidthPx === value) {
      return;
    }
    state = { ...state, borderWidthPx: value };
    emit();
  },
  setCornerRadiusPercent(value: number | null) {
    if (state.cornerRadiusPercent === value) {
      return;
    }
    state = { ...state, cornerRadiusPercent: value };
    emit();
  },
  setFontSizePx(value: number | null) {
    if (state.fontSizePx === value) {
      return;
    }
    state = { ...state, fontSizePx: value };
    emit();
  },
  setLineHeightPx(value: number | null) {
    if (state.lineHeightPx === value) {
      return;
    }
    state = { ...state, lineHeightPx: value };
    emit();
  },
  /** Keep font size + line height in lockstep so spacing doesn't jump while dragging size. */
  setFontSizeWithLineHeight(fontSizePx: number, lineHeightPx: number) {
    if (state.fontSizePx === fontSizePx && state.lineHeightPx === lineHeightPx) {
      return;
    }
    state = { ...state, fontSizePx, lineHeightPx };
    emit();
  },
  setQuoteBoxBorderWidthPx(value: number | null) {
    if (state.quoteBoxBorderWidthPx === value) {
      return;
    }
    state = { ...state, quoteBoxBorderWidthPx: value };
    emit();
  },
  setQuoteBoxCornerRadiusPercent(value: number | null) {
    if (state.quoteBoxCornerRadiusPercent === value) {
      return;
    }
    state = { ...state, quoteBoxCornerRadiusPercent: value };
    emit();
  },
  clear() {
    if (
      state.borderWidthPx == null &&
      state.cornerRadiusPercent == null &&
      state.fontSizePx == null &&
      state.lineHeightPx == null &&
      state.quoteBoxBorderWidthPx == null &&
      state.quoteBoxCornerRadiusPercent == null
    ) {
      return;
    }
    state = {
      borderWidthPx: null,
      cornerRadiusPercent: null,
      fontSizePx: null,
      lineHeightPx: null,
      quoteBoxBorderWidthPx: null,
      quoteBoxCornerRadiusPercent: null,
    };
    emit();
  },
};

export function useLiveEditPreview(): LiveEditPreviewState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
