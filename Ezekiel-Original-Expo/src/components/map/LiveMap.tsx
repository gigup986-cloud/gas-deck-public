/**
 * Live geographic map built from OpenStreetMap tiles and real latitude /
 * longitude pairs. No illustrative geometry and no hardcoded plants: every pin
 * is placed with the Web Mercator projection from discovery data.
 *
 * Uses only React Native primitives, so it works on Android, iOS and web
 * without adding a native mapping dependency.
 */
import { House } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import type { RoutePoint } from '@/services/routeService';
import { radii, useTheme } from '@/theme';

import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';

const REF_WIDTH = 354;
const TILE = 256;

export type LiveMapPin = {
  id: string;
  label: string;
  description: string;
  latitude: number;
  longitude: number;
  highlighted?: boolean;
};

type Props = {
  center: { latitude: number; longitude: number };
  centerLabel?: string;
  pins?: LiveMapPin[];
  radiusKm?: number;
  height?: number;
  scanning?: boolean;
  /** Decoded road path from /api/geo/route, or straight-line fallback endpoints. */
  route?: RoutePoint[];
  routeInfo?: string;
  onPinPress?: (id: string) => void;
};

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function worldPixel(latitude: number, longitude: number, zoom: number) {
  const scale = TILE * Math.pow(2, zoom);
  const x = ((longitude + 180) / 360) * scale;
  const sin = Math.sin(toRadians(latitude));
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function zoomFor(radiusKm: number): number {
  if (radiusKm <= 1) return 16;
  if (radiusKm <= 3) return 15;
  return 14;
}

export function LiveMap({
  center,
  centerLabel = 'You · GPS',
  pins = [],
  radiusKm = 5,
  height = 230,
  scanning = false,
  route = [],
  routeInfo,
  onPinPress,
}: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(REF_WIDTH);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const scale = width / REF_WIDTH;
  const canvasHeight = height * scale;
  const zoom = zoomFor(radiusKm);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const geometry = useMemo(() => {
    const origin = worldPixel(center.latitude, center.longitude, zoom);
    const left = origin.x - width / 2;
    const top = origin.y - canvasHeight / 2;
    const tiles: { key: string; x: number; y: number; left: number; top: number }[] = [];
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width) / TILE); tx += 1) {
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + canvasHeight) / TILE); ty += 1) {
        tiles.push({
          key: `${zoom}/${tx}/${ty}`,
          x: tx,
          y: ty,
          left: tx * TILE - left,
          top: ty * TILE - top,
        });
      }
    }
    const projected = pins
      .filter((pin) => Number.isFinite(pin.latitude) && Number.isFinite(pin.longitude))
      .map((pin) => {
        const pixel = worldPixel(pin.latitude, pin.longitude, zoom);
        return { ...pin, left: pixel.x - left, top: pixel.y - top };
      })
      .filter((pin) => pin.left >= -40 && pin.left <= width + 40 && pin.top >= -24 && pin.top <= canvasHeight + 24);

    const routePoints = route
      .filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude))
      .map((point) => {
        const pixel = worldPixel(point.latitude, point.longitude, zoom);
        return { left: pixel.x - left, top: pixel.y - top };
      });

    // Metres per pixel at this latitude, for the search-radius overlay.
    const metresPerPixel = (40075016.686 * Math.cos(toRadians(center.latitude))) / (TILE * Math.pow(2, zoom));
    return { tiles, projected, routePoints, radiusPx: (radiusKm * 1000) / metresPerPixel };
  }, [canvasHeight, center.latitude, center.longitude, pins, radiusKm, route, width, zoom]);

  // A pin's station name is shown on hover (desktop) and on tap (mobile), and
  // stays visible for the highlighted pin. The tooltip is clamped to the map so
  // it is never clipped at the edges.
  const highlightedPin = pins.find((pin) => pin.highlighted);
  const tooltipPin = geometry.projected.find((pin) => pin.id === (activePinId ?? highlightedPin?.id));

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="image"
      accessibilityLabel={`Live map centred on GPS coordinates ${center.latitude.toFixed(5)}, ${center.longitude.toFixed(5)}. ${geometry.projected.map((p) => p.description).join('. ')}`}
      style={[
        styles.root,
        {
          height: canvasHeight,
          backgroundColor: colors.mapBackground,
          borderRadius: radii.card,
        },
      ]}
    >
      {!tilesFailed
        ? geometry.tiles.map((tile) => (
            <Image
              key={tile.key}
              source={{ uri: `https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png` }}
              style={[styles.tile, { left: tile.left, top: tile.top }]}
              onError={() => setTilesFailed(true)}
            />
          ))
        : null}

      {geometry.radiusPx > 24 && geometry.radiusPx < Math.max(width, canvasHeight) * 2 ? (
        <View
          pointerEvents="none"
          style={[
            styles.radius,
            {
              width: geometry.radiusPx * 2,
              height: geometry.radiusPx * 2,
              borderRadius: geometry.radiusPx,
              borderColor: colors.actionPrimary,
              opacity: scanning ? 0.85 : 0.5,
              left: width / 2 - geometry.radiusPx,
              top: canvasHeight / 2 - geometry.radiusPx,
            },
          ]}
        />
      ) : null}

      {geometry.routePoints.length > 1 ? (
        <Svg width={width} height={canvasHeight} style={styles.overlay} pointerEvents="none">
          <Polyline
            points={geometry.routePoints.map((point) => `${point.left},${point.top}`).join(' ')}
            stroke={colors.actionPrimary}
            strokeWidth={4}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="7 5"
            fill="none"
            opacity={0.95}
          />
        </Svg>
      ) : null}

      {geometry.projected.map((pin) => (
        <Pressable
          key={pin.id}
          accessibilityRole="button"
          accessibilityLabel={pin.description}
          onPress={() => {
            setActivePinId(pin.id);
            onPinPress?.(pin.id);
          }}
          onHoverIn={() => setActivePinId(pin.id)}
          onHoverOut={() => setActivePinId(null)}
          style={[
            styles.pin,
            pin.highlighted
              ? { backgroundColor: colors.actionPrimary }
              : { backgroundColor: colors.mapChip, borderWidth: 1, borderColor: colors.textSecondary },
            { left: pin.left - 33, top: pin.top - 17.5 },
          ]}
        >
          <AppText
            variant="badge"
            weight="extraBold"
            color={pin.highlighted ? 'onActionPrimary' : 'textPrimary'}
            style={styles.pinText}
          >
            {pin.label}
          </AppText>
        </Pressable>
      ))}

      {tooltipPin ? (
        <View
          pointerEvents="none"
          accessibilityRole="text"
          style={[
            styles.pinTooltip,
            {
              left: Math.min(Math.max(tooltipPin.left - 72, 6), Math.max(6, width - 144)),
              top: Math.max(4, tooltipPin.top - 46),
              backgroundColor: colors.mapChip,
              borderColor: colors.borderOrder,
            },
          ]}
        >
          <AppText variant="micro" weight="bold" numberOfLines={2}>
            {tooltipPin.description}
          </AppText>
        </View>
      ) : null}

      <View
        pointerEvents="none"
        style={[styles.customer, { backgroundColor: colors.illustrationCoral, left: width / 2 - 17, top: canvasHeight / 2 - 17 }]}
      >
        <Icon icon={House} size={18} rawColor="#FFFFFF" />
      </View>
      {centerLabel ? (
        <View
          pointerEvents="none"
          style={[styles.customerLabel, { backgroundColor: colors.mapChip, left: width / 2 - 30, top: canvasHeight / 2 + 22 }]}
        >
          <AppText variant="nav" weight="bold">
            {centerLabel}
          </AppText>
        </View>
      ) : null}

      <View pointerEvents="none" style={[styles.disclosure, { backgroundColor: colors.mapChip }]}>
        <AppText variant="nav" weight="semiBold" color="textSecondary">
          {tilesFailed ? 'Map tiles offline · pins use live GPS coordinates' : 'Live map · OpenStreetMap'}
        </AppText>
      </View>
      {routeInfo ? (
        <View pointerEvents="none" style={[styles.routeChip, { backgroundColor: colors.mapChip }]}>
          <AppText variant="nav" weight="bold">
            {routeInfo}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', overflow: 'hidden' },
  overlay: { position: 'absolute', left: 0, top: 0 },
  tile: { position: 'absolute', width: TILE + 1, height: TILE + 1 },
  routeChip: { position: 'absolute', left: 12, bottom: 12, borderRadius: 12.5, paddingHorizontal: 9, paddingVertical: 5 },
  radius: { position: 'absolute', borderWidth: 2, opacity: 0.6 },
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
  pinTooltip: {
    position: 'absolute',
    width: 138,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    zIndex: 2,
  },
  customer: { position: 'absolute', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  customerLabel: { position: 'absolute', borderRadius: 10.5, paddingHorizontal: 8, paddingVertical: 3 },
  disclosure: { position: 'absolute', left: 12, top: 12, borderRadius: 12.5, paddingHorizontal: 9, paddingVertical: 5 },
});
