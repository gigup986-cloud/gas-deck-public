/**
 * Account — shared by customer and merchant tabs. Not in the Figma file;
 * built from the card / option recipes.
 *
 * Sections: profile, account settings, preferences, support & legal,
 * demo controls (remove in the backend phase), log out, delete account.
 */
import { router, type Href } from 'expo-router';
import {
  Bell,
  ChevronRight,
  CreditCard,
  FileText,
  Headphones,
  LogOut,
  MapPin,
  Monitor,
  Moon,
  Shield,
  Store,
  Sun,
  Trash2,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Avatar, Badge, Button, Card, Divider, Icon, OptionButton, Toggle } from '@/components/ui';
import { useMerchantStore } from '@/store/merchantStore';
import { signOutEverywhere } from '@/store/reset';
import { useSessionStore } from '@/store/sessionStore';
import { useSettingsStore, type ThemePreference } from '@/store/settingsStore';
import { radii, useTheme } from '@/theme';
import { initialsOf } from '@/utils/format';
import { formatNationalPhone } from '@/utils/validation';

const THEMES: { id: ThemePreference; label: string; icon: LucideIcon }[] = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

function MenuRow({ icon, label, href, danger = false }: { icon: LucideIcon; label: string; href: Href; danger?: boolean }) {
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.7 }]}
    >
      <Icon icon={icon} size={20} color={danger ? 'illustrationCoral' : 'actionPrimaryText'} />
      <AppText variant="bodySmall" weight="bold" color={danger ? 'illustrationCoral' : 'textPrimary'} style={styles.flex}>
        {label}
      </AppText>
      <Icon icon={ChevronRight} size={18} color="textSecondary" />
    </Pressable>
  );
}

function MenuGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.group, { backgroundColor: colors.surfaceCard, borderColor: colors.borderDefault }]}>{children}</View>;
}

export function AccountScreen() {
  const user = useSessionStore((s) => s.user);
  const merchant = useMerchantStore((s) => s.profile);
  const settings = useSettingsStore();
  const isMerchant = user?.role === 'merchant';

  return (
    <Screen>
      <AppText variant="refillTitle" accessibilityRole="header" style={styles.title}>
        Account
      </AppText>

      {user ? (
        <Card style={styles.profile}>
          <Avatar initials={initialsOf(isMerchant ? (merchant?.businessName ?? user.fullName) : user.fullName)} round />
          <View style={styles.flex}>
            <AppText variant="cardHeading">{isMerchant ? (merchant?.businessName ?? user.fullName) : user.fullName}</AppText>
            <AppText variant="caption" color="textSecondary">
              {`+234 ${formatNationalPhone(user.phone)} · ${user.email}`}
            </AppText>
            <View style={styles.badges}>
              <Badge label={isMerchant ? 'Merchant' : 'Customer'} tone="lavender" />
              {isMerchant && merchant ? (
                <Badge label={merchant.verification === 'verified' ? 'Verified' : 'Pending verification'} tone={merchant.verification === 'verified' ? 'success' : 'peach'} />
              ) : null}
            </View>
          </View>
        </Card>
      ) : null}

      <MenuGroup>
        <MenuRow icon={UserRound} label="Edit profile" href="/account/profile" />
        {isMerchant ? (
          <MenuRow icon={Store} label="Stock & prices" href="/merchant/home/stock" />
        ) : (
          <>
            <MenuRow icon={MapPin} label="Saved addresses" href="/account/addresses" />
            <MenuRow icon={CreditCard} label="Payment methods" href="/account/payment-methods" />
            <MenuRow icon={Store} label="Become a gas merchant" href="/merchant-apply" />
          </>
        )}
        <MenuRow icon={Bell} label="Notifications" href="/notifications" />
        {String(user?.role ?? '').toUpperCase() === 'ADMIN' ? (
          <MenuRow icon={Shield} label="Review merchant applications" href="/admin/merchant-applications" />
        ) : null}
      </MenuGroup>

      <View style={styles.section}>
        <AppText variant="sectionTitle">Preferences</AppText>
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
          {THEMES.map((t) => (
            <OptionButton key={t.id} label={t.label} icon={t.icon} selected={settings.themePreference === t.id} onPress={() => settings.setThemePreference(t.id)} />
          ))}
        </View>
        <Card radius={radii.control} style={styles.toggleRow}>
          <View style={styles.flex}>
            <AppText variant="bodySmall" weight="extraBold">
              Order updates
            </AppText>
            <AppText variant="micro" color="textSecondary">
              Notify me when my order is accepted, on the way and delivered.
            </AppText>
          </View>
          <Toggle value={settings.orderUpdates} onValueChange={settings.setOrderUpdates} accessibilityLabel="Order update notifications" />
        </Card>
      </View>

      <MenuGroup>
        {isMerchant ? <MenuRow icon={Headphones} label="Help & support" href="/support" /> : null}
        <MenuRow icon={FileText} label="Terms of Service" href="/legal/terms" />
        <MenuRow icon={Shield} label="Privacy Policy" href="/legal/privacy" />
      </MenuGroup>

      <View style={styles.section}>
        <AppText variant="sectionTitle">Demo controls</AppText>
        <Card tone="selected" radius={18} style={styles.demo}>
          <AppText variant="caption" color="textSecondary">
            For design review only — these switches force the designed error states until a backend exists.
          </AppText>
          <View style={styles.toggleRowPlain}>
            <View style={styles.flex}>
              <AppText variant="bodySmall" weight="extraBold">
                Simulate connection lost
              </AppText>
              <AppText variant="micro" color="textSecondary">
                Merchant search fails → “Connection lost”.
              </AppText>
            </View>
            <Toggle value={settings.simulateOffline} onValueChange={settings.setSimulateOffline} accessibilityLabel="Simulate connection lost" />
          </View>
          <Divider />
          <View style={styles.toggleRowPlain}>
            <View style={styles.flex}>
              <AppText variant="bodySmall" weight="extraBold">
                Simulate payment timeout
              </AppText>
              <AppText variant="micro" color="textSecondary">
                Online payment → “Payment status unknown”.
              </AppText>
            </View>
            <Toggle value={settings.simulatePaymentTimeout} onValueChange={settings.setSimulatePaymentTimeout} accessibilityLabel="Simulate payment timeout" />
          </View>
          <AppText variant="micro" color="textSecondary">
            Tip: a 1 km search radius returns no sample merchants (“Let’s look a little further”).
          </AppText>
        </Card>
      </View>

      <Button
        label="Log out"
        variant="secondary"
        icon={LogOut}
        onPress={() => {
          signOutEverywhere();
          router.replace('/welcome');
        }}
      />
      <MenuGroup>
        <MenuRow icon={Trash2} label="Delete account" href="/account/delete" danger />
      </MenuGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 8 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  flex: { flex: 1, gap: 2 },
  group: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  section: { gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleRowPlain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  demo: { gap: 12 },
});
