import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import { useApolloMapStore } from '@/stores/apolloMapStore';

/**
 * Render the imported (read-only) Apollo HD-map onto the canvas. Apollo
 * entities are bridged into the map store and rendered by the cold layer, so
 * this hook only frames the imported bounds whenever they change.
 */
export function useApolloLayer(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  const bounds = useApolloMapStore((s) => s.bounds);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !bounds) return;

    const apply = () => {
      if (!mapLoadedRef.current) return;
      map.fitBounds(bounds, { padding: 60, animate: true, duration: 600 });
    };

    apply();
    if (!mapLoadedRef.current) {
      map.once('load', apply);
      return () => {
        map.off('load', apply);
      };
    }
    return undefined;
  }, [bounds, mapRef, mapLoadedRef]);
}

// Bounds are computed in the Apollo IO worker during import.
