/**
 * Stock & prices (dashboard "Manage"). Price per kg and delivery fee are what
 * customers see when comparing merchants.
 */
import { router } from 'expo-router';
import { Banknote, Truck, Warehouse } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Card, OptionButton, TextField, Toggle } from '@/components/ui';
import { NetworkError } from '@/services/errors';
import { ApiError } from '@/services/http';
import { useMerchantStore } from '@/store/merchantStore';
import { radii } from '@/theme';
import { formatNaira, groupThousands } from '@/utils/format';
import { parseNumericInput } from '@/utils/pricing';

const SIZE_OPTIONS = [3, 6, 12.5, 25, 50];

type Errors = Partial<Record<'availableKg' | 'pricePerKg' | 'deliveryFee' | 'sizes', string | null>>;

export default function StockScreen() {
  const stock = useMerchantStore((s) => s.stock);
  const saveStockRemote = useMerchantStore((s) => s.saveStockRemote);

  const [inStock, setInStock] = useState(stock.inStock);
  const [availableKg, setAvailableKg] = useState(String(stock.availableKg));
  const [pricePerKg, setPricePerKg] = useState(groupThousands(stock.pricePerKg));
  const [deliveryFee, setDeliveryFee] = useState(groupThousands(stock.deliveryFee));
  const [sizes, setSizes] = useState<number[]>(stock.sizes);
  const [errors, setErrors] = useState<Errors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleSize = (s: number) => setSizes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s].sort((a, b) => a - b)));

  const onSave = async () => {
    const kg = parseNumericInput(availableKg);
    const price = parseNumericInput(pricePerKg);
    const fee = parseNumericInput(deliveryFee);
    const validHalfKg = Number.isFinite(kg) && kg >= 0 && kg <= 100000 && Math.abs(Math.round(kg * 2) - kg * 2) < 1e-6;
    const next: Errors = {
      availableKg: validHalfKg ? null : 'Enter stock in 0.5 kg increments (e.g. 12.5 or 500).',
      pricePerKg: Number.isFinite(price) && price >= 200 && price <= 10000 ? null : 'Enter a price between ₦200 and ₦10,000 per kg.',
      deliveryFee: Number.isFinite(fee) && fee >= 0 && fee <= 20000 ? null : 'Enter a delivery fee up to ₦20,000.',
      sizes: sizes.length ? null : 'Choose at least one cylinder size.',
    };
    setErrors(next);
    setSaveError(null);
    if (Object.values(next).some(Boolean)) return;

    setSaving(true);
    try {
      await saveStockRemote({ inStock, availableKg: Math.round(kg * 2) / 2, pricePerKg: Math.round(price), deliveryFee: Math.round(fee), sizes });
      router.back();
    } catch (e) {
      setSaveError(e instanceof ApiError || e instanceof NetworkError ? e.message : 'Could not save stock settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen edges={['top']}>
      <PageHeader title="Stock & prices" />
      <Card radius={radii.control} style={styles.row}>
        <View style={styles.flex}>
          <AppText variant="bodySmall" weight="extraBold">
            In stock
          </AppText>
          <AppText variant="micro" color="textSecondary">
            Turn off to stop new orders without closing your shop.
          </AppText>
        </View>
        <Toggle value={inStock} onValueChange={setInStock} accessibilityLabel="In stock" />
      </Card>

      <TextField label="Gas available (kg)" icon={Warehouse} value={availableKg} onChangeText={setAvailableKg} error={errors.availableKg} keyboardType="decimal-pad" maxLength={7} />
      <TextField label="Price per kg (₦)" icon={Banknote} value={pricePerKg} onChangeText={setPricePerKg} error={errors.pricePerKg} keyboardType="number-pad" maxLength={7} />
      <TextField label="Delivery fee (₦)" icon={Truck} value={deliveryFee} onChangeText={setDeliveryFee} error={errors.deliveryFee} keyboardType="number-pad" maxLength={7} />

      <View style={styles.section}>
        <AppText variant="fieldLabel">Cylinder sizes you refill</AppText>
        <View style={styles.sizes} accessibilityLabel="Cylinder sizes">
          {SIZE_OPTIONS.map((s) => (
            <OptionButton key={s} label={`${s} kg`} selected={sizes.includes(s)} onPress={() => toggleSize(s)} radius={radii.sizeChip} style={styles.size} />
          ))}
        </View>
        {errors.sizes ? (
          <AppText variant="micro" color="illustrationCoral" accessibilityRole="alert">
            {errors.sizes}
          </AppText>
        ) : null}
      </View>

      <AppText variant="micro" color="textSecondary">
        {`Customers will see a 12.5 kg refill at ${formatNaira(Math.round((parseNumericInput(pricePerKg) || 0) * 12.5))} + delivery.`}
      </AppText>
      {saveError ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {saveError}
        </AppText>
      ) : null}
      <Button label="Save stock & prices" icon={null} onPress={onSave} loading={saving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 2 },
  section: { gap: 10 },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  size: { flexGrow: 0, flexBasis: '30%' },
});
