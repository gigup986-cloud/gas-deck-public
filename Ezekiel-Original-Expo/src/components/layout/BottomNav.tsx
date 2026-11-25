/**
 * Bottom navigation (04.4): 64 px destinations + safe-area inset, 21 px
 * outline icons, 4 px icon–label gap, 10 px labels. Active = violet + Bold,
 * inactive = #81798A + Medium.
 *
 * Used as the `tabBar` of the expo-router <Tabs>. Only routes listed in
 * `items` are rendered, in that order.
 */
import type { BottomTabBarProps } from 'expo-router/tabs';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sizes, spacing, useTheme } from '@/theme';

import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { MAX_CONTENT_WIDTH } from './Screen';

export type NavItem = {
  /** Route name as declared in the Tabs layout. */
  route: string;
  label: string;
  icon: LucideIcon;
};

export function createBottomNav(items: readonly NavItem[]) {
  return function BottomNav({ state, emitter, navigateToTab }: BottomTabBarProps) {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const activeRoute = state.routes[state.index]?.name;

    return (
      <View
        style={[
          styles.bar,
          { backgroundColor: colors.navSurface, borderTopColor: colors.navBorder, paddingBottom: Math.max(insets.bottom, 8) },
        ]}
        accessibilityRole="tablist"
      >
        <View style={styles.row}>
          {items.map((item) => {
            const route = state.routes.find((r) => r.name === item.route);
            if (!route) return null;
            const focused = activeRoute === item.route;

            // Mirrors the stock tab bar: emitting `tabPress` lets a nested stack
            // pop to its root when the active tab is tapped again.
            const onPress = () => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            };

            return (
              <Pressable
                key={item.route}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                aria-selected={focused}
                style={styles.item}
              >
                <Icon icon={item.icon} size={sizes.navIcon} color={focused ? 'actionPrimaryText' : 'textSecondary'} />
                <AppText variant="nav" weight={focused ? 'bold' : 'medium'} color={focused ? 'actionPrimaryText' : 'textSecondary'}>
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth },
  row: {
    flexDirection: 'row',
    height: sizes.navHeight,
    paddingHorizontal: 14,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.navIconLabel },
});
