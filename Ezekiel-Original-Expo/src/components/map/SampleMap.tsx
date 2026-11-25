/**
 * Illustrative neighbourhood map ("Sample map · not live geography").
 *
 * Geometry is copied from the Figma vectors in a 354 × H reference space:
 * block grid, arterial streets (19 px) and lanes (7 px). Chips and pins are
 * React Native views positioned with the same scale, so text stays crisp and
 * accessible. This is NOT a real map — swap for react-native-maps once live
 * geography and merchant coordinates exist.
 */
import { House, Store } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { radii, useTheme } from '@/theme';

import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';

const REF_WIDTH = 354;

type Point = { x: number; y: number };

export type MapPin = Point & {
  label: string;
  highlighted?: boolean;
  /** Accessible description, e.g. "Sample Merchant A, 1.2 km away". */
  description?: string;
};

type Props = {
  /** Reference height (Figma: 230 list / 240 scan / 205 status / 180 confirm). */
  height?: number;
  customer?: Point;
  customerLabel?: string;
  pins?: MapPin[];
  /** Square store marker used on the customer–merchant match card. */
  store?: Point;
  /** Dashed violet route polyline in reference coordinates. */
  route?: Point[];
  /** Small chip such as "1.8 km away". */
  chip?: Point & { label: string };
  /** Animated search rings around the customer. */
  scanning?: boolean;
  showDisclosure?: boolean;
  showPlaceLabels?: boolean;
  /** Clip the top corners only (when the map sits on top of a card). */
  attachedBottom?: boolean;
};

// Block grid exported from the Figma "Neighborhood buildings" frame: [x, y, w, h].
const BLOCKS: readonly [number, number, number, number][] = [
  [10, 8, 31, 26], [60, 8, 35, 31], [110, 8, 39, 26], [160, 8, 31, 31], [210, 8, 35, 26], [260, 8, 39, 31], [310, 8, 31, 26],
  [15, 55, 35, 26], [65, 55, 39, 31], [115, 55, 31, 26], [165, 55, 35, 31], [215, 55, 39, 26], [315, 55, 35, 26],
  [10, 102, 39, 26], [60, 102, 31, 31], [110, 102, 35, 26], [160, 102, 39, 31], [210, 102, 31, 26], [260, 102, 35, 31], [310, 102, 39, 26],
  [15, 149, 31, 26], [65, 149, 35, 31], [115, 149, 39, 26], [165, 149, 31, 31], [215, 149, 35, 26], [265, 149, 39, 31], [315, 149, 31, 26],
  [10, 196, 35, 26], [60, 196, 39, 31], [110, 196, 31, 26], [160, 196, 35, 31], [210, 196, 39, 26], [260, 196, 31, 31], [310, 196, 35, 26],
  [10, 243, 31, 26], [60, 243, 35, 31], [110, 243, 39, 26], [160, 243, 31, 31], [210, 243, 35, 26], [260, 243, 39, 31], [310, 243, 31, 26],
];
const PARK: readonly [number, number, number, number] = [265, 55, 31, 31];

const ARTERIALS = 'M0 108.1C80 80.5 185 124.2 354 78.2M188 0C174 60 207 149.5 168 230';
const LANES =
  'M216.599 96.1723L216.51 96.891L216.714 97.5854L226.526 131.016L192.084 139.004L105.883 118.496L105.349 118.368L104.801 118.411L76.7906 120.587L82.527 85.6674L82.6002 85.2201L82.5573 84.7699L75.1793 7.0043L143.553 17.2611L144.028 17.3324L144.504 17.2738L227.587 6.975L216.599 96.1723ZM68.0465 5.93496L75.5455 84.9779L69.6051 121.145L4.04944 126.239L14.5416 48.7699L14.6041 48.3031L14.5416 47.8363L9.1676 7.67031L51.9801 3.5248L68.0465 5.93496Z';

export function SampleMap({
  height = 230,
  customer = { x: 177, y: 129 },
  customerLabel = 'You · demo',
  pins = [],
  store,
  route,
  chip,
  scanning = false,
  showDisclosure = true,
  showPlaceLabels = true,
  attachedBottom = false,
}: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(REF_WIDTH);
  const scale = width / REF_WIDTH;
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!scanning) return;
    let loop: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    // Respect the OS "reduce motion" setting.
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      // Native driver: the pulse is a transformed View, not an SVG prop.
      loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }));
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [pulse, scanning]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const at = (p: Point) => ({ left: p.x * scale, top: p.y * scale });

  // Ring grows from the inner radar ring (r 52.5) to the search radius (r 105.5).
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [52.5 / 105.5, 1] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  const routePath = route?.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="image"
      accessibilityLabel={`Sample map, not live geography. ${pins.map((p) => p.description ?? p.label).join('. ')}`}
      style={[
        styles.root,
        {
          height: height * scale,
          backgroundColor: colors.mapBackground,
          borderRadius: radii.card,
        },
        attachedBottom && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${REF_WIDTH} ${height}`}>
        <G>
          {BLOCKS.map(([x, y, w, h]) => (
            <Rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={5} fill={colors.mapBlock} />
          ))}
          <Rect x={PARK[0]} y={PARK[1]} width={PARK[2]} height={PARK[3]} rx={5} fill={colors.mapPark} />
          <Path d={ARTERIALS} stroke={colors.mapStreet} strokeWidth={19} strokeLinecap="round" fill="none" />
          <G transform="translate(42.927 41.4)">
            <Path d={LANES} stroke={colors.mapStreet} strokeWidth={7} strokeLinecap="round" fill="none" />
          </G>
          {scanning ? (
            <>
              <Circle cx={customer.x} cy={customer.y} r={105.5} fill={colors.surfaceSelected} opacity={0.36} stroke={colors.actionPrimary} strokeWidth={1} />
              <Circle cx={customer.x} cy={customer.y} r={87} stroke={colors.actionPrimary} strokeWidth={2} opacity={0.5} fill="none" />
              <Circle cx={customer.x} cy={customer.y} r={52.5} stroke={colors.actionPrimary} strokeWidth={1} opacity={0.3} fill="none" />
            </>
          ) : null}
          {routePath ? (
            <Path d={routePath} stroke={colors.actionPrimary} strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" fill="none" />
          ) : null}
        </G>
      </Svg>

      {scanning ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulse,
            {
              left: (customer.x - 105.5) * scale,
              top: (customer.y - 105.5) * scale,
              width: 211 * scale,
              height: 211 * scale,
              borderRadius: 105.5 * scale,
              borderColor: colors.actionPrimary,
              opacity: pulseOpacity,
              transform: [{ scale: pulseScale }],
            },
          ]}
        />
      ) : null}

      {showPlaceLabels ? (
        <>
          <PlaceLabel text="Market" style={at({ x: 15, y: 43.7 })} />
          <PlaceLabel text="Clinic" style={at({ x: 284, y: 121.9 })} />
          {height >= 215 ? <PlaceLabel text="Junction" style={at({ x: 213, y: 195.5 })} /> : null}
        </>
      ) : null}

      {store ? (
        <View style={[styles.store, { backgroundColor: colors.actionPrimary }, at({ x: store.x - 19, y: store.y - 19 })]}>
          <Icon icon={Store} size={20} color="onActionPrimary" />
        </View>
      ) : null}

      {pins.map((pin) => (
        <View
          key={pin.label}
          style={[
            styles.pin,
            pin.highlighted
              ? { backgroundColor: colors.actionPrimary }
              : { backgroundColor: colors.mapChip, borderWidth: 1, borderColor: colors.textSecondary },
            at({ x: pin.x - 33, y: pin.y - 17.5 }),
          ]}
        >
          <AppText variant="badge" weight="extraBold" color={pin.highlighted ? 'onActionPrimary' : 'textPrimary'} style={styles.pinText}>
            {pin.label}
          </AppText>
        </View>
      ))}

      <View style={[styles.customer, { backgroundColor: colors.illustrationCoral }, at({ x: customer.x - 17, y: customer.y - 17 })]}>
        <Icon icon={House} size={18} rawColor="#FFFFFF" />
      </View>
      {customerLabel ? (
        <View style={[styles.customerLabel, { backgroundColor: colors.mapChip }, at({ x: customer.x - 30, y: customer.y + 22 })]}>
          <AppText variant="nav" weight="bold">
            {customerLabel}
          </AppText>
        </View>
      ) : null}

      {chip ? (
        <View style={[styles.chip, { backgroundColor: colors.mapChip }, at(chip)]}>
          <AppText variant="caption" weight="bold">
            {chip.label}
          </AppText>
        </View>
      ) : null}

      {showDisclosure ? (
        <View style={[styles.disclosure, { backgroundColor: colors.mapChip }]}>
          <AppText variant="nav" weight="semiBold" color="textSecondary">
            Sample map · not live geography
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function PlaceLabel({ text, style }: { text: string; style: { left: number; top: number } }) {
  return (
    <AppText variant="nav" weight="regular" color="textSecondary" style={[styles.place, style]}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', overflow: 'hidden' },
  place: { position: 'absolute' },
  pulse: { position: 'absolute', borderWidth: 2 },
  disclosure: { position: 'absolute', left: 12, top: 12, borderRadius: 12.5, paddingHorizontal: 9, paddingVertical: 5 },
  pin: {
    position: 'absolute',
    minWidth: 66,
    height: 35,
    borderRadius: 13,
    paddingHorizontal: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinText: { fontSize: 11 },
  customer: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerLabel: { position: 'absolute', borderRadius: 10.5, paddingHorizontal: 8, paddingVertical: 3 },
  store: { position: 'absolute', width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chip: { position: 'absolute', borderRadius: radii.pill, paddingHorizontal: 12, paddingVertical: 5 },
});
