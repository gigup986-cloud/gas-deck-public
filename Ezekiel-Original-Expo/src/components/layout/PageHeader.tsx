/**
 * Workspace page header (refill flow, match, payment):
 *   [36 px back] 12 px  Page label (16 Bold)  ……  [40 × 44 flame]
 * followed optionally by the demo context row:
 *   (Demo • placeholder data)  ……  REFILL · 2 OF 4
 */
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ENV } from '@/config/env';

import { FlameLogo } from '../brand/Logo';
import { AppText } from '../ui/AppText';
import { Badge } from '../ui/Badge';
import { IconButton } from '../ui/Misc';

type Props = {
  title: string;
  /** e.g. { step: 2, total: 4 } renders "REFILL · 2 OF 4". */
  progress?: { step: number; total: number };
  /** Shows the "Demo • placeholder data" disclosure badge. */
  demo?: boolean;
  onBack?: () => void;
};

export function PageHeader({ title, progress, demo = false, onBack }: Props) {
  const handleBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  const showDemoBadge = demo && ENV.useMocks;

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <IconButton icon={ArrowLeft} onPress={handleBack} accessibilityLabel="Go back" size={36} iconSize={19} bordered={false} />
        <AppText variant="pageLabel" style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </AppText>
        <FlameLogo />
      </View>
      {showDemoBadge || progress ? (
        <View style={styles.contextRow}>
          {showDemoBadge ? <Badge label="Demo • placeholder data" tone="lavender" /> : <View />}
          {progress ? (
            <AppText variant="eyebrow" color="textSecondary" accessibilityLabel={`Refill step ${progress.step} of ${progress.total}`}>
              {`REFILL · ${progress.step} OF ${progress.total}`}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  title: { flex: 1, marginLeft: 12 },
  contextRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
