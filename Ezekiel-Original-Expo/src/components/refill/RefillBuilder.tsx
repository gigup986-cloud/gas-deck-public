/**
 * Refill builder card on the customer dashboard (Figma "Refill builder",
 * 354 × 400, 20 px padding, 18 px section gap, gradient fill).
 *
 * "price or kg": the customer types EITHER a naira budget or a weight; Submit
 * converts one into the other at the reference unit price and updates the
 * breakdown. Whichever field was edited last is treated as the source.
 */
import { Truck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useRefillStore } from '@/store/refillStore';
import { fontFamily, radii, sizes, spacing, useTheme } from '@/theme';
import { formatKg, formatNaira, groupThousands } from '@/utils/format';
import { MAX_REFILL_KG, MIN_REFILL_KG, buildQuote, clampKg, kgForBudget, parseNumericInput, REFERENCE_PRICE_PER_KG } from '@/utils/pricing';

import { GasCylinder } from '../illustrations/GasCylinder';
import { AppText } from '../ui/AppText';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Divider, PriceRow } from '../ui/Misc';
import { GradientPanel } from './GradientPanel';

export function RefillBuilder({ onFindMerchant }: { onFindMerchant: () => void }) {
  const { colors } = useTheme();
  const kg = useRefillStore((s) => s.kg);
  const setKg = useRefillStore((s) => s.setKg);
  const quote = buildQuote(kg);

  const [price, setPrice] = useState('');
  const [weight, setWeight] = useState('');
  const [source, setSource] = useState<'price' | 'kg' | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Applies the pending price/weight input to the store. Returns an error message. */
  const applyInput = (): string | null => {
    if (source === 'price') {
      const naira = parseNumericInput(price);
      const minBudget = MIN_REFILL_KG * REFERENCE_PRICE_PER_KG;
      if (!Number.isFinite(naira) || naira < minBudget) {
        return `Enter at least ${formatNaira(minBudget)}.`;
      }
      const next = kgForBudget(naira);
      setKg(next);
      setWeight(formatKg(next));
      setPrice(groupThousands(buildQuote(next).subtotal));
      return null;
    }
    if (source === 'kg') {
      const value = parseNumericInput(weight);
      if (!Number.isFinite(value) || value < MIN_REFILL_KG || value > MAX_REFILL_KG) {
        return `Enter between ${MIN_REFILL_KG} and ${MAX_REFILL_KG} kg.`;
      }
      const next = clampKg(Math.round(value * 2) / 2);
      setKg(next);
      setWeight(formatKg(next));
      setPrice(groupThousands(buildQuote(next).subtotal));
      return null;
    }
    return 'Type a price or a weight first.';
  };

  const onSubmit = () => setError(applyInput());

  // "Find my gas merchant" must not silently use a stale kg value: apply the
  // pending input first, then navigate only when it is valid.
  const onFind = () => {
    const message = applyInput();
    setError(message);
    if (!message) onFindMerchant();
  };

  const inputStyle = [styles.chip, styles.input, { backgroundColor: colors.surfaceCard, color: colors.textPrimary }];

  return (
    <GradientPanel>
      <View style={styles.intro}>
        <View style={styles.introCopy}>
          <AppText variant="refillTitle" accessibilityRole="header">
            Running low?
          </AppText>
          <AppText variant="caption" color="textSecondary">
            A fresh refill, without leaving home.
          </AppText>
          <Badge label="5–10 min delivery" tone="neutral" icon={Truck} style={styles.eta} />
        </View>
        <GasCylinder />
      </View>

      <View style={styles.section}>
        <AppText variant="fieldLabel">price or kg</AppText>
        <View style={styles.sizes}>
          <TextInput
            value={price}
            onChangeText={(t) => {
              setPrice(t);
              setSource('price');
            }}
            placeholder={groupThousands(quote.subtotal)}
            placeholderTextColor={colors.placeholder}
            keyboardType="number-pad"
            maxLength={9}
            accessibilityLabel="Budget in naira"
            style={inputStyle}
            maxFontSizeMultiplier={1.4}
          />
          <TextInput
            value={weight}
            onChangeText={(t) => {
              setWeight(t);
              setSource('kg');
            }}
            placeholder={formatKg(kg)}
            placeholderTextColor={colors.placeholder}
            keyboardType="decimal-pad"
            maxLength={7}
            accessibilityLabel="Weight in kilograms"
            style={inputStyle}
            maxFontSizeMultiplier={1.4}
          />
          <Pressable
            onPress={onSubmit}
            accessibilityRole="button"
            accessibilityLabel="Submit price or weight"
            style={({ pressed }) => [styles.chip, { backgroundColor: colors.actionPrimary }, pressed && { opacity: 0.85 }]}
          >
            <AppText variant="cta" color="onActionPrimary">
              Submit
            </AppText>
          </Pressable>
        </View>
        {error ? (
          <AppText variant="micro" color="illustrationCoral" accessibilityRole="alert">
            {error}
          </AppText>
        ) : null}
      </View>

      <View style={styles.breakdown}>
        <PriceRow label={`${formatKg(quote.kg)} LPG refill`} value={formatNaira(quote.subtotal)} />
        <PriceRow label="Delivery to your door" value={formatNaira(quote.deliveryFee)} />
        <Divider color={colors.borderPrice} />
        <View style={styles.total} accessible accessibilityLabel={`Total ${formatNaira(quote.total)}`}>
          <AppText variant="bodySmall" weight="extraBold">
            Total
          </AppText>
          <AppText variant="wordmark">{formatNaira(quote.total)}</AppText>
        </View>
      </View>

      <Button label="Find my gas merchant" onPress={onFind} />
    </GradientPanel>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', gap: 10 },
  introCopy: { flex: 1, gap: 6 },
  eta: { marginTop: 4 },
  section: { gap: 9 },
  sizes: { flexDirection: 'row', gap: spacing.chipGap },
  chip: {
    // flexBasis/minWidth 0 stop web <input>s from imposing an intrinsic width.
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    height: sizes.optionHeight,
    borderRadius: radii.sizeChip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    textAlign: 'center',
    fontFamily: fontFamily.bold,
    fontSize: 15,
    paddingHorizontal: 6,
    includeFontPadding: false,
  },
  breakdown: { gap: 6 },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
