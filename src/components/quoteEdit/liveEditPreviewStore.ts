import { useSyncExternalStore } from 'react';

export type LiveEditPreviewState = {
  borderWidthPx: number | null;
  cornerRadiusPercent: number | null;
};

let state: LiveEditPreviewState = {
  borderWidthPx: null,
  cornerRadiusPercent: null,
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
  clear() {
    if (state.borderWidthPx == null && state.cornerRadiusPercent == null) {
      return;
    }
    state = { borderWidthPx: null, cornerRadiusPercent: null };
    emit();
  },
};

export function useLiveEditPreview(): LiveEditPreviewState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
