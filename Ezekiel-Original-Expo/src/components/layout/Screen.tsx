/**
 * Screen scaffold.
 *
 * - Applies the app background and the 24 px gutter (354 px content at the
 *   402 px reference width).
 * - Uses real safe-area insets instead of the drawn 52 px status bar
 *   (handoff 04.6: "use platform safe areas").
 * - Content always scrolls; on wide screens (tablets / web) the column is
 *   capped and centred because no larger breakpoint has been designed.
 */
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/theme';

/** Widest content column before centring kicks in. */
export const MAX_CONTENT_WIDTH = 520;

type Props = {
  children: ReactNode;
  /** Vertical gap between direct children. */
  gap?: number;
  /** Set false for screens that render their own scroll container. */
  scroll?: boolean;
  /** Bottom edge is handled by the tab bar on tabbed screens. */
  edges?: Edge[];
  /** Pinned below the scroll view (e.g. a CTA). */
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Screen({ children, gap = 18, scroll = true, edges = ['top'], footer, contentStyle, testID }: Props) {
  const { colors } = useTheme();

  const body = (
    <View style={[styles.column, { gap }, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: colors.surfaceApp }]} testID={testID}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {body}
          </ScrollView>
        ) : (
          <View style={[styles.root, styles.scrollContent]}>{body}</View>
        )}
        {footer ? <View style={[styles.column, styles.footer]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.gutter,
    paddingTop: 8,
    paddingBottom: 24,
  },
  column: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  footer: { paddingHorizontal: spacing.gutter, paddingBottom: 12 },
});
