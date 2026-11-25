/**
 * Renders a legal document (Terms / Privacy) from `src/content/legal.ts`.
 */
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Card } from '@/components/ui';
import type { LegalDocument } from '@/content/legal';

export function LegalScreen({ doc }: { doc: LegalDocument }) {
  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title={doc.title} />
      <Card tone="notice" radius={18}>
        <AppText variant="caption" weight="bold">
          Draft — must be reviewed by a qualified lawyer before launch.
        </AppText>
      </Card>
      <AppText variant="caption" color="textSecondary">{`Last updated: ${doc.updated}`}</AppText>
      {doc.sections.map((s) => (
        <View key={s.heading} style={styles.section}>
          <AppText variant="cardHeading" accessibilityRole="header">
            {s.heading}
          </AppText>
          {s.body.map((p, i) => (
            <AppText key={i} variant="bodySmall" color="textSecondary">
              {p}
            </AppText>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 6 },
});
