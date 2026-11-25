/**
 * Figma: "Welcome to Gas Deck" (4:2168).
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { BadgeCheck, ShieldCheck, Truck } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Logo';
import { Screen } from '@/components/layout/Screen';
import { AppText, Badge, Button } from '@/components/ui';
import { radii, useTheme } from '@/theme';

const kitchenPhoto = require('../../../assets/images/welcome-kitchen.jpg');

export default function WelcomeScreen() {
  const { colors } = useTheme();

  return (
    <Screen gap={0} edges={['top', 'bottom']}>
      {/* Brand header */}
      <View style={styles.header}>
        <BrandLockup />
        <Badge label="A little warmth. Delivered." tone="peach" />
      </View>

      {/* Original kitchen photograph — 354 × 304, radius 32, fill crop. */}
      <View style={styles.photoWrap}>
        <Image
          source={kitchenPhoto}
          contentFit="cover"
          style={styles.photo}
          accessibilityLabel="A woman smiling while cooking at a gas stove in a warm home kitchen"
          accessible
        />
        <View style={[styles.promise, { backgroundColor: colors.surfaceCard }]}>
          <Badge label="5–10 min" tone="lavender" icon={Truck} />
          <AppText variant="caption" weight="semiBold">
            From tap to doorstep
          </AppText>
        </View>
      </View>

      {/* Message */}
      <View style={styles.message}>
        <AppText variant="badge" color="actionPrimaryText" style={styles.eyebrow}>
          GOOD FOOD STARTS WITH GAS DECK
        </AppText>
        <AppText variant="welcomeHeadline" accessibilityRole="header">
          Keep the kitchen going.
        </AppText>
        <AppText variant="body" color="textSecondary">
          Cooking gas, delivered by trusted local merchants. More family time. Less refill hassle.
        </AppText>
      </View>

      {/* Trust promises */}
      <View style={styles.trust}>
        <Badge label="Verified merchants" tone="lavender" icon={BadgeCheck} style={styles.trustBadge} />
        <Badge label="Safe delivery" tone="lavender" icon={ShieldCheck} style={styles.trustBadge} />
      </View>

      <View style={styles.spacer} />

      {/* Actions */}
      <View style={styles.actions}>
        <Button label="Get started" onPress={() => router.push('/register')} />
        <Pressable onPress={() => router.push('/login')} accessibilityRole="link" hitSlop={8} style={styles.loginLink}>
          <AppText variant="bodySmall" weight="semiBold" color="actionPrimaryText" align="center">
            Already part of Gas Deck? Log in
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, flexWrap: 'wrap', gap: 8 },
  photoWrap: { marginTop: 41, aspectRatio: 354 / 304, borderRadius: radii.photo, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  promise: {
    position: 'absolute',
    left: 16,
    bottom: 16,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  message: { marginTop: 41, gap: 12 },
  eyebrow: { letterSpacing: 0.2 },
  trust: { marginTop: 41, flexDirection: 'row', justifyContent: 'space-between' },
  trustBadge: { backgroundColor: 'transparent', paddingHorizontal: 10 },
  spacer: { flexGrow: 1, minHeight: 41 },
  actions: { gap: 17 },
  loginLink: { paddingVertical: 2 },
});
