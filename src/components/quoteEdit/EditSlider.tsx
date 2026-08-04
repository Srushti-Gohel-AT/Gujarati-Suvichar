import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Slider } from '@miblanchard/react-native-slider';
import { createThemedStyles, useTheme } from '../../theme';

const BUBBLE_HEIGHT = 26;
const BUBBLE_WIDTH = 52;

type EditSliderProps = {
  value: number;
  minimumValue: number;
  maximumValue: number;
  step?: number;
  formatValue: (value: number) => string;
  /**
   * Live preview updates. Parent must NOT pass these back into `value`
   * until the gesture ends, or the thumb will stutter.
   */
  onValueChange: (value: number) => void;
  /** Called when the user starts dragging. */
  onSlidingStart?: (value: number) => void;
  /** Commit / undo history — called when the finger lifts. */
  onSlidingComplete?: (value: number) => void;
};

function clamp(
  raw: number,
  minimumValue: number,
  maximumValue: number,
): number {
  return Math.min(maximumValue, Math.max(minimumValue, raw));
}

function snapToStep(
  raw: number,
  minimumValue: number,
  maximumValue: number,
  step: number,
): number {
  const ranged = clamp(raw, minimumValue, maximumValue);
  if (step <= 0) {
    return ranged;
  }
  const snapped =
    Math.round((ranged - minimumValue) / step) * step + minimumValue;
  // Avoid float noise for decimal steps (e.g. 0.1 → 1.5).
  const decimals = String(step).includes('.')
    ? String(step).split('.')[1]?.length ?? 0
    : 0;
  return clamp(
    Number(snapped.toFixed(decimals)),
    minimumValue,
    maximumValue,
  );
}

export function EditSlider({
  value,
  minimumValue,
  maximumValue,
  step = 1,
  formatValue,
  onValueChange,
  onSlidingStart,
  onSlidingComplete,
}: EditSliderProps) {
  const { theme } = useTheme();
  const layout = theme.components.quoteCardEdit;
  const styles = useMemo(() => createSliderStyles(theme), [theme]);
  const isDark = theme.scheme === 'dark';
  const activeColor = isDark
    ? 'rgba(101, 178, 255, 1)'
    : layout.sliderActiveColor;

  const [bubbleValue, setBubbleValue] = useState(value);
  const [sliderValue, setSliderValue] = useState(value);
  const isSlidingRef = useRef(false);
  const lastEmittedRef = useRef<number | null>(null);

  const onValueChangeRef = useRef(onValueChange);
  const onSlidingStartRef = useRef(onSlidingStart);
  const onSlidingCompleteRef = useRef(onSlidingComplete);
  onValueChangeRef.current = onValueChange;
  onSlidingStartRef.current = onSlidingStart;
  onSlidingCompleteRef.current = onSlidingComplete;

  useEffect(() => {
    if (!isSlidingRef.current) {
      setBubbleValue(value);
      setSliderValue(value);
      lastEmittedRef.current = value;
    }
  }, [value]);

  const emitLive = useCallback(
    (raw: number) => {
      const continuous = clamp(raw, minimumValue, maximumValue);
      const snapped = snapToStep(
        continuous,
        minimumValue,
        maximumValue,
        step,
      );
      setBubbleValue(snapped);
      // Push continuous values so the card preview tracks the finger immediately.
      if (lastEmittedRef.current === continuous) {
        return;
      }
      lastEmittedRef.current = continuous;
      onValueChangeRef.current(continuous);
    },
    [maximumValue, minimumValue, step],
  );

  const renderBubble = useCallback(
    () => (
      <View style={styles.bubbleWrap} pointerEvents="none">
        <View style={styles.bubbleCaret} />
        <View style={styles.bubble}>
          <Text numberOfLines={1} style={styles.bubbleText}>
            {formatValue(bubbleValue)}
          </Text>
        </View>
      </View>
    ),
    [bubbleValue, formatValue, styles],
  );

  return (
    <View style={styles.wrapper}>
      <Slider
        // Stable while dragging so Animated fill/thumb aren't reset every frame.
        value={sliderValue}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={0}
        animateTransitions={false}
        animationType="timing"
        trackClickable
        minimumTrackTintColor={activeColor}
        maximumTrackTintColor={layout.sliderInactiveColor}
        containerStyle={styles.container}
        trackStyle={styles.track}
        thumbStyle={styles.thumb}
        thumbTouchSize={{
          width: layout.sliderThumbSize + 28,
          height: layout.sliderThumbSize + 28,
        }}
        onSlidingStart={values => {
          isSlidingRef.current = true;
          const raw = values[0] ?? sliderValue;
          onSlidingStartRef.current?.(
            snapToStep(raw, minimumValue, maximumValue, step),
          );
          emitLive(raw);
        }}
        onValueChange={values => {
          emitLive(values[0] ?? bubbleValue);
        }}
        onSlidingComplete={values => {
          const next = snapToStep(
            values[0] ?? bubbleValue,
            minimumValue,
            maximumValue,
            step,
          );
          isSlidingRef.current = false;
          lastEmittedRef.current = next;
          setBubbleValue(next);
          setSliderValue(next);
          onValueChangeRef.current(next);
          onSlidingCompleteRef.current?.(next);
        }}
        renderBelowThumbComponent={renderBubble}
      />
    </View>
  );
}

function createSliderStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const layout = theme.components.quoteCardEdit;
  const isDark = theme.scheme === 'dark';
  const activeColor = isDark
    ? 'rgba(101, 178, 255, 1)'
    : layout.sliderActiveColor;

  return createThemedStyles(theme, _t => ({
    wrapper: {
      paddingTop: 12,
      paddingBottom: 8,
    },
    container: {
      height: 40,
      justifyContent: 'center',
    },
    track: {
      height: layout.sliderTrackHeight,
      borderRadius: layout.sliderTrackHeight / 2,
    },
    thumb: {
      width: layout.sliderThumbSize,
      height: layout.sliderThumbSize,
      borderRadius: layout.sliderThumbSize / 2,
      backgroundColor: '#FFFFFF',
      borderWidth: 2,
      borderColor: activeColor,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.2,
      shadowRadius: 2,
    },
    bubbleWrap: {
      alignItems: 'center',
      marginTop: 6,
      transform: [{ translateX: -(BUBBLE_WIDTH / 2) }],
      width: BUBBLE_WIDTH,
    },
    bubbleCaret: {
      width: 8,
      height: 8,
      backgroundColor: layout.sliderBubbleBackground,
      borderColor: layout.sliderBubbleBorderColor,
      borderTopWidth: 1,
      borderLeftWidth: 1,
      transform: [{ rotate: '45deg' }],
      marginBottom: -5,
      zIndex: 1,
    },
    bubble: {
      width: BUBBLE_WIDTH,
      height: BUBBLE_HEIGHT,
      borderRadius: 6,
      backgroundColor: layout.sliderBubbleBackground,
      overflow: 'hidden',
      elevation: 0.5,
      shadowColor: '#000',
      shadowOffset: { width: 1, height: 1 },
      shadowOpacity: 0.12,
      shadowRadius: 2,
    },
    // System font + platform vertical centering — Anek metrics won't center "12px".
    bubbleText: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      fontSize: 12,
      fontWeight: '500',
      color: layout.sliderBubbleText,
      textAlign: 'center',
      ...Platform.select({
        ios: {
          lineHeight: BUBBLE_HEIGHT,
        },
        android: {
          includeFontPadding: false,
          textAlignVertical: 'center' as const,
        },
      }),
    },
  }));
}
