import { useMemo } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';

type DiscardConfirmModalProps = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DiscardConfirmModal({
  visible,
  onCancel,
  onConfirm,
}: DiscardConfirmModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createModalStyles(theme), [theme]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent>
      <Pressable
        style={styles.backdrop}
        accessibilityRole="button"
        accessibilityLabel={strings.quoteEdit.discardConfirmNo}
        onPress={onCancel}>
        <Pressable style={styles.card} onPress={e => e.stopPropagation()}>
          <Text style={styles.title}>
            {strings.quoteEdit.discardConfirmTitle}
          </Text>
          <Text style={styles.body}>
            {strings.quoteEdit.discardConfirmMessage}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.quoteEdit.discardConfirmYes}
            onPress={onConfirm}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryPressed,
            ]}>
            <Text style={styles.primaryLabel}>
              {strings.quoteEdit.discardConfirmYes}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.quoteEdit.discardConfirmNo}
            onPress={onCancel}
            hitSlop={8}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryPressed,
            ]}>
            <Text style={styles.secondaryLabel}>
              {strings.quoteEdit.discardConfirmNo}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createModalStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const isDark = theme.scheme === 'dark';

  return createThemedStyles(theme, t => ({
    backdrop: {
      flex: 1,
      backgroundColor: t.colors.modalBackdrop,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    card: {
      width: '100%',
      maxWidth: 320,
      backgroundColor: isDark ? 'rgba(17, 17, 17, 1)' : t.colors.surface,
      borderRadius: 20,
      paddingTop: 28,
      paddingBottom: 24,
      paddingHorizontal: 20,
      alignItems: 'center',
    },
    title: {
      fontFamily: 'AnekGujarati-Bold',
      fontSize: 20,
      color: isDark ? '#FFFFFF' : 'black',
      textAlign: 'center',
      includeFontPadding: false,
      marginBottom: 8,
      paddingHorizontal: 8,
    },
    body: {
      fontFamily: 'AnekGujarati-Regular',
      fontSize: 16,
      color: isDark ? 'rgba(176, 176, 176, 1)' : t.colors.textPrimary,
      textAlign: 'center',
      includeFontPadding: false,
      marginBottom: 24,
      paddingHorizontal: 4,
      lineHeight: 24,
    },
    primaryButton: {
      width: 280,
      maxWidth: '100%',
      height: 50,
      borderRadius: 500,
      backgroundColor: isDark
        ? 'rgba(101, 178, 255, 1)'
        : 'rgba(26, 103, 255, 1)',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      marginBottom: 12,
    },
    primaryPressed: {
      opacity: 0.85,
    },
    primaryLabel: {
      fontFamily: 'AnekGujarati-Medium',
      fontSize: 16,
      color: '#FFFFFF',
      textAlign: 'center',
      includeFontPadding: false,
    },
    secondaryButton: {
      width: 280,
      maxWidth: '100%',
      height: 50,
      borderRadius: 500,
      backgroundColor: isDark
        ? 'rgba(255, 255, 255, 0.08)'
        : 'rgba(240, 240, 240, 1)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(176, 176, 176, 0.4)'
        : 'rgba(210, 214, 219, 1)',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    secondaryPressed: {
      opacity: 0.85,
    },
    secondaryLabel: {
      fontFamily: 'AnekGujarati-Medium',
      fontSize: 16,
      color: isDark ? '#FFFFFF' : 'rgba(42, 59, 83, 1)',
      textAlign: 'center',
      includeFontPadding: false,
      letterSpacing: 0,
    },
  }));
}
