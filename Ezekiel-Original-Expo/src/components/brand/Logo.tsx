/**
 * Supplied flame artwork — rendered from the ORIGINAL PNG, never traced or
 * recoloured (handoff 01.4 "Keep the original"). The asset is trimmed to its
 * visible bounds and exported at 1×/2×/3× for the 40 × 44 header slot.
 */
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { sizes, typeScale } from '@/theme';

import { AppText } from '../ui/AppText';

const flame = require('../../../assets/brand/flame-logo.png');

/** Native aspect ratio of the trimmed artwork (680 × 821). */
const FLAME_RATIO = 680 / 821;

export function FlameLogo({ height = sizes.logoSlot.height }: { height?: number }) {
  return (
    <View style={{ width: sizes.logoSlot.width * (height / sizes.logoSlot.height), height, alignItems: 'center', justifyContent: 'center' }}>
      <Image
        source={flame}
        style={{ height, width: height * FLAME_RATIO }}
        contentFit="contain"
        accessibilityLabel="Gas Deck"
        accessible
      />
    </View>
  );
}

/** Flame + "Gas Deck" wordmark (23 / 33.35 ExtraBold, 9 px gap). */
export function BrandLockup() {
  return (
    <View style={styles.lockup} accessible accessibilityRole="header" accessibilityLabel="Gas Deck">
      <FlameLogo />
      <AppText variant="wordmark" style={styles.wordmark}>
        Gas Deck
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  wordmark: { lineHeight: typeScale.wordmark.lineHeight },
});
