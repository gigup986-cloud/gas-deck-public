/** Loads the route for the current customer position and selected plant. */
import { useEffect, useState } from 'react';

import { fetchRoute, type RoutePoint, type RouteResult } from '@/services/routeService';

export function useLiveRoute(origin: RoutePoint | null, destination: RoutePoint | null) {
  const [route, setRoute] = useState<RouteResult | null>(null);

  const originLat = origin?.latitude;
  const originLng = origin?.longitude;
  const destinationLat = destination?.latitude;
  const destinationLng = destination?.longitude;
  const hasEndpoints =
    typeof originLat === 'number' &&
    typeof originLng === 'number' &&
    typeof destinationLat === 'number' &&
    typeof destinationLng === 'number';

  useEffect(() => {
    if (!hasEndpoints) return;
    let cancelled = false;
    fetchRoute(
      { latitude: originLat as number, longitude: originLng as number },
      { latitude: destinationLat as number, longitude: destinationLng as number },
    )
      .then((result) => {
        if (!cancelled) setRoute(result);
      })
      .catch(() => {
        if (!cancelled) setRoute(null);
      });
    return () => {
      cancelled = true;
    };
  }, [hasEndpoints, originLat, originLng, destinationLat, destinationLng]);

  // Mask a stale route as soon as the selection/destination disappears.
  return { route: hasEndpoints ? route : null };
}
