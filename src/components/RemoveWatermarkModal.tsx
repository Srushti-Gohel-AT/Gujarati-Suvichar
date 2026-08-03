import { useMemo } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import { CloseIcon, WatermarkRewardIcon } from './icons';

type RemoveWatermarkModalProps = {
  visible: boolean;
  onClose: () => void;
  /** Called when the user chooses to watch the ad (removes watermark). */
  onWatchAd: () => void;
};

export function RemoveWatermarkModal({
  visible,
  onClose,
  onWatchAd,
}: RemoveWatermarkModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createModalStyles(theme), [theme]);
  const isDark = theme.scheme === 'dark';
  const iconColor = isDark ? 'rgba(101, 178, 255, 1)' : '#1A67FF';
  const closeIconColor = isDark ? '#FFFFFF' : '#1A1A1A';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent>
      <Pressable
        style={styles.backdrop}
        accessibilityRole="button"
        accessibilityLabel={strings.quoteEdit.close}
        onPress={onClose}>
        <Pressable style={styles.card} onPress={e => e.stopPropagation()}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.quoteEdit.close}
            hitSlop={8}
            onPress={onClose}
            style={styles.closeButton}>
            <CloseIcon color={closeIconColor} size={20} />
          </Pressable>

          <View style={styles.iconWrap}>
            <WatermarkRewardIcon color={iconColor} size={40} />
          </View>

          <Text style={styles.title}>
            {strings.quoteEdit.removeWatermarkTitle}
          </Text>
          <Text style={styles.body}>
            {strings.quoteEdit.removeWatermarkBody}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.quoteEdit.watchAd}
            onPress={onWatchAd}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryPressed,
            ]}>
            <Text style={styles.primaryLabel}>
              {strings.quoteEdit.watchAd}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.quoteEdit.close}
            onPress={onClose}
            hitSlop={8}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryPressed,
            ]}>
            <Text style={styles.secondaryLabel}>
              {strings.quoteEdit.close}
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
    closeButton: {
      position: 'absolute',
      top: 12,
      right: 12,
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2,
    },
    iconWrap: {
      marginBottom: 16,
    },
    title: {
      fontFamily: 'AnekGujarati-Medium',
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
      paddingVertical: 8,
      paddingHorizontal: 16,
    },
    secondaryPressed: {
      opacity: 0.7,
    },
    secondaryLabel: {
      fontFamily: 'AnekGujarati-Regular',
      fontSize: 16,
      color: isDark ? 'rgba(176, 176, 176, 1)' : 'rgba(42, 59, 83, 1)',
      textAlign: 'center',
      includeFontPadding: false,
      letterSpacing: 0,
    },
  }));
}
