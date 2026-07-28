import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { strings } from '../../i18n';
import { createThemedStyles, useTheme } from '../../theme';
import { CloseIcon } from '../icons';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const OPEN_MS = 300;
const CLOSE_MS = 260;

type EditToolSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function EditToolSheet({
  visible,
  title,
  onClose,
  children,
}: EditToolSheetProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createSheetStyles(theme), [theme]);
  const layout = theme.components.quoteCardEdit;

  const [mounted, setMounted] = useState(false);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const wasVisibleRef = useRef(false);
  const closeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const wasVisible = wasVisibleRef.current;

    // Already open — do not restart slide animation on re-renders / tab changes.
    if (visible && wasVisible) {
      return;
    }

    if (visible && !wasVisible) {
      wasVisibleRef.current = true;
      closeAnimRef.current?.stop();
      closeAnimRef.current = null;
      setMounted(true);
      backdropOpacity.setValue(0);
      sheetTranslateY.setValue(SCREEN_HEIGHT);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          Animated.parallel([
            Animated.timing(backdropOpacity, {
              toValue: 1,
              duration: OPEN_MS,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(sheetTranslateY, {
              toValue: 0,
              duration: OPEN_MS,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]).start();
        });
      });
      return;
    }

    if (!visible && wasVisible) {
      wasVisibleRef.current = false;
      const closeAnim = Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: CLOSE_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: SCREEN_HEIGHT,
          duration: CLOSE_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);
      closeAnimRef.current = closeAnim;
      closeAnim.start(({ finished }) => {
        if (finished) {
          setMounted(false);
          sheetTranslateY.setValue(SCREEN_HEIGHT);
          backdropOpacity.setValue(0);
        }
        closeAnimRef.current = null;
      });
    }
  }, [visible, backdropOpacity, sheetTranslateY]);

  if (!mounted) {
    return null;
  }

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent>
      <View style={styles.root} pointerEvents="box-none">
        <Animated.View
          style={[styles.backdrop, { opacity: backdropOpacity }]}
          pointerEvents={visible ? 'auto' : 'none'}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.quoteEdit.close}
            style={styles.backdropPress}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: layout.sheetPaddingBottom + insets.bottom,
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}>
          <View style={styles.handleRow}>
            <View style={styles.handle} />
          </View>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.quoteEdit.close}
              hitSlop={8}
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.closePressed,
              ]}>
              <CloseIcon
                color={theme.colors.textPrimary}
                size={layout.closeIconSize}
              />
            </Pressable>
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

function createSheetStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const layout = theme.components.quoteCardEdit;
  const isDark = theme.scheme === 'dark';

  return createThemedStyles(theme, t => ({
    root: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: t.colors.modalBackdrop,
    },
    backdropPress: {
      flex: 1,
    },
    sheet: {
      backgroundColor: isDark ? 'rgba(17, 17, 17, 1)' : t.colors.surface,
      borderTopLeftRadius: layout.sheetRadius,
      borderTopRightRadius: layout.sheetRadius,
      paddingHorizontal: layout.sheetPaddingHorizontal,
      paddingTop: 8,
      maxHeight: '75%' as const,
    },
    handleRow: {
      alignItems: 'center',
      marginBottom: 8,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: 'rgba(0,0,0,0.18)',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    title: {
      fontFamily: 'AnekGujarati-Bold',
      fontSize: layout.sheetTitleSize,
      color: t.colors.textPrimary,
      includeFontPadding: false,
    },
    closeButton: {
      width: layout.closeIconSize,
      height: layout.closeIconSize,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closePressed: {
      opacity: 0.6,
    },
  }));
}
