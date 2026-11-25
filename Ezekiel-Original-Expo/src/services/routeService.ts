/**
 * Road route between the customer and a selected plant.
 *
 * The backend returns a decoded `path` (Google road polyline when configured,
 * otherwise the validated straight-line endpoints) plus distance and duration.
 * In mock mode the client derives the same shape locally so the UI keeps working.
 */
import { ENV } from '@/config/env';

import { api } from './http';

export type RoutePoint = { latitude: number; longitude: number };

export type RouteResult = {
  source: string;
  distanceMeters: number;
  durationMinutes: number;
  path: RoutePoint[];
  polyline?: string | null;
};

const EARTH_RADIUS_KM = 6371.0088;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function straightLineMeters(origin: RoutePoint, destination: RoutePoint): number {
  const dLat = toRadians(destination.latitude - origin.latitude);
  const dLng = toRadians(destination.longitude - origin.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(origin.latitude)) *
      Math.cos(toRadians(destination.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a))) * 1000;
}

export async function fetchRoute(origin: RoutePoint, destination: RoutePoint): Promise<RouteResult> {
  if (ENV.useMocks) {
    return {
      source: 'demo-straight-line',
      distanceMeters: Math.round(straightLineMeters(origin, destination)),
      durationMinutes: 1,
      path: [origin, destination],
      polyline: null,
    };
  }

  const qs = new URLSearchParams({
    originLatitude: String(origin.latitude),
    originLongitude: String(origin.longitude),
    destinationLatitude: String(destination.latitude),
    destinationLongitude: String(destination.longitude),
  });
  const data = await api<{
    source: string;
    distanceMeters?: number;
    distanceKm?: number;
    durationMinutes?: number;
    path?: RoutePoint[];
    polyline?: string | null;
  }>(`/api/geo/route?${qs.toString()}`);

  const path = Array.isArray(data.path) && data.path.length > 1 ? data.path : [origin, destination];
  return {
    source: data.source,
    distanceMeters: Math.round(data.distanceMeters ?? (data.distanceKm ?? 0) * 1000),
    durationMinutes: data.durationMinutes ?? 1,
    path,
    polyline: data.polyline ?? null,
  };
}
