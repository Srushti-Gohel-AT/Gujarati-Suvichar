import { useCallback, useMemo } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { getPlayStoreShareUrl } from '../config/app';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import { ReferralIllustration } from './icons';

type BannerVariant = {
  /** Left → right: dark brand, then light under the illustration. */
  colors: readonly [string, string];
  locations: readonly [number, number];
  accent: string;
};

/** Left = dark, right = lighter. Green uses brand greens; blue keeps Figma mint. */
const BANNER_VARIANTS: readonly BannerVariant[] = [
  {
    colors: ['#059669', '#35C699'],
    locations: [0, 1],
    accent: '#059669',
  },
  {
    // Figma: linear-gradient(273.57deg, #EFFEF9 0.82%, #0067B3 78.91%) as L→R
    colors: ['#0067B3', '#EFFEF9'],
    locations: [0.2109, 0.9918],
    accent: '#0067B3',
  },
];

type ReferralBannerProps = {
  variantIndex?: number;
};

export function ReferralBanner({ variantIndex = 0 }: ReferralBannerProps) {
  const { theme } = useTheme();
  const variant = BANNER_VARIANTS[variantIndex % BANNER_VARIANTS.length];
  const styles = useMemo(
    () => createBannerStyles(theme, variant.accent),
    [theme, variant.accent],
  );

  const handleInvite = useCallback(async () => {
    try {
      await Share.share({
        message: `${strings.settings.shareMessage}\n${getPlayStoreShareUrl()}`,
        title: strings.settings.shareTitle,
      });
    } catch {
      // User dismissed share sheet
    }
  }, []);

  return (
    <LinearGradient
      colors={[...variant.colors]}
      locations={[...variant.locations]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={styles.banner}>
      <View style={styles.textContent}>
        <Text style={styles.subtitle}>મિત્રોને આમંત્રિત કરો</Text>
        <Text style={styles.title}>
          દરેક રેફરલ પર{'\n'}મેળવો ખાસ લાભ.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="આમંત્રિત કરો"
          onPress={handleInvite}
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}>
          <Text style={styles.buttonText}>આમંત્રિત કરો</Text>
        </Pressable>
      </View>
      <View style={styles.illustration}>
        <ReferralIllustration
          width={185}
          height={192}
          accentColor={variant.accent}
        />
      </View>
    </LinearGradient>
  );
}

function createBannerStyles(
  theme: ReturnType<typeof useTheme>['theme'],
  accent: string,
) {
  return createThemedStyles(theme, _t => ({
    banner: {
      height: 180,
      borderRadius: 16,
      flexDirection: 'row',
      overflow: 'hidden',
      position: 'relative',
    },
    textContent: {
      flex: 1,
      paddingTop: 16,
      paddingLeft: 16,
      paddingBottom: 16,
      zIndex: 1,
    },
    subtitle: {
      fontFamily: 'AnekGujarati-Medium',
      fontSize: 12,
      color: 'rgba(255, 255, 255, 0.85)',
    },
    title: {
      fontFamily: 'AnekGujarati-Bold',
      fontSize: 20,
      color: '#FFFFFF',
      marginTop: 7,
    },
    button: {
      width: 90,
      height: 32,
      borderRadius: 6,
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 10,
    },
    buttonPressed: {
      opacity: 0.8,
    },
    buttonText: {
      fontFamily: 'AnekGujarati-Bold',
      fontSize: 14,
      color: accent,
      textAlign: 'center',
      includeFontPadding: false,
      paddingTop: 3,
    },
    illustration: {
      width: 185,
      height: 192,
      position: 'absolute',
      top: -12,
      right: -5,
    },
  }));
}
