import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Bike, ExternalLink, MapPin, Navigation } from 'lucide-react';
import type { OrderStatus } from '../types';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
const DEFAULT_KITCHEN_ADDRESS = '120 Main Street, City Center';
const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 };

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

interface DeliveryRouteMapProps {
  destinationAddress: string;
  fulfillmentType: 'delivery' | 'takeaway';
  status: OrderStatus;
  kitchenAddress?: string;
  googleMapsUrl?: string;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function isQuotaError(err: unknown): boolean {
  const msg = String(err ?? '').toUpperCase();
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OVERQUOTA') ||
    msg.includes('QUOTA') ||
    msg.includes('429')
  );
}

interface RouteOverlayProps {
  origin: string;
  destination: string;
  status: OrderStatus;
  onSummary: (summary: RouteSummary | null) => void;
  onError: (message: string | null) => void;
}

function RouteOverlay({
  origin,
  destination,
  status,
  onSummary,
  onError,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const onSummaryRef = useRef(onSummary);
  const onErrorRef = useRef(onError);

  const [originPos, setOriginPos] = useState<google.maps.LatLngLiteral | null>(null);
  const [destPos, setDestPos] = useState<google.maps.LatLngLiteral | null>(null);
  const [routePath, setRoutePath] = useState<google.maps.LatLngLiteral[]>([]);
  const [riderProgress, setRiderProgress] = useState(0.45);

  useEffect(() => {
    onSummaryRef.current = onSummary;
    onErrorRef.current = onError;
  });

  const originKey = origin.trim();
  const destinationKey = destination.trim();

  useEffect(() => {
    if (!routesLib || !map || !originKey || !destinationKey) return;

    const requestKey = `${originKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originKey,
        destination: destinationKey,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          onSummaryRef.current(null);
          onErrorRef.current('Could not find a driving route for this address.');
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        const extractedPath: google.maps.LatLngLiteral[] = [];
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#111111',
            strokeOpacity: 0.9,
            strokeWeight: 4,
          });
          polyline.setMap(map);
          const pts = polyline.getPath();
          for (let i = 0; i < pts.getLength(); i += 1) {
            const p = pts.getAt(i);
            extractedPath.push({ lat: p.lat(), lng: p.lng() });
          }
        });
        polylinesRef.current = newPolylines;

        if (extractedPath.length > 0) {
          setRoutePath(extractedPath);
          setOriginPos(extractedPath[0]);
          setDestPos(extractedPath[extractedPath.length - 1]);
        }

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 52);
        }

        onSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onSummaryRef.current(null);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onErrorRef.current('Unable to load route preview for this address.');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey]);

  useEffect(() => {
    if (status !== 'out_for_delivery' || routePath.length < 2) return;
    const timer = window.setInterval(() => {
      setRiderProgress((prev) => (prev >= 0.88 ? 0.25 : prev + 0.04));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [status, routePath.length]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  let riderPos: google.maps.LatLngLiteral | null = null;
  if (routePath.length >= 2) {
    if (status === 'out_for_delivery') {
      const idx = Math.min(
        routePath.length - 1,
        Math.max(0, Math.floor(riderProgress * (routePath.length - 1)))
      );
      riderPos = routePath[idx];
    } else if (status === 'delivered') {
      riderPos = destPos;
    } else if (status !== 'rejected') {
      riderPos = originPos;
    }
  }

  return (
    <>
      {originPos && (
        <AdvancedMarker position={originPos} title="Restaurant Kitchen">
          <Pin background="#111111" borderColor="#111111" glyphColor="#FFFFFF" />
        </AdvancedMarker>
      )}
      {destPos && (
        <AdvancedMarker position={destPos} title={`Delivery: ${destination}`}>
          <Pin background="#444441" borderColor="#111111" glyphColor="#FFFFFF" />
        </AdvancedMarker>
      )}
      {riderPos && status === 'out_for_delivery' && (
        <AdvancedMarker position={riderPos} title="Courier en route">
          <div className="w-9 h-9 rounded-full bg-[#111111] text-white shadow-lg ring-4 ring-black/15 flex items-center justify-center">
            <Bike className="w-4 h-4" />
          </div>
        </AdvancedMarker>
      )}
    </>
  );
}

interface PickupPinProps {
  address: string;
}

function PickupPin({ address }: PickupPinProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [pos, setPos] = useState<google.maps.LatLngLiteral | null>(null);
  const fetchedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!placesLib || !map || fetchedRef.current === address) return;
    let cancelled = false;
    fetchedRef.current = address;

    placesLib.Place.searchByText({
      textQuery: address,
      fields: ['location', 'displayName'],
      maxResultCount: 1,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const loc = places?.[0]?.location;
        if (loc) {
          const literal = { lat: loc.lat(), lng: loc.lng() };
          setPos(literal);
          map.setCenter(literal);
          map.setZoom(15);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, map, address]);

  if (!pos) return null;
  return (
    <AdvancedMarker position={pos} title="Pickup Counter">
      <Pin background="#111111" borderColor="#111111" glyphColor="#FFFFFF" />
    </AdvancedMarker>
  );
}

export function DeliveryRouteMap({
  destinationAddress,
  fulfillmentType,
  status,
  kitchenAddress = DEFAULT_KITCHEN_ADDRESS,
  googleMapsUrl = 'https://maps.google.com',
}: DeliveryRouteMapProps) {
  const [summary, setSummary] = useState<RouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  if (!MAPS_API_KEY) {
    return (
      <div className="rounded-2xl border border-[#E6E6E2] bg-[#F5F5F3] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[#111111]">Delivery Route Preview</p>
            <p className="text-xs text-[#6E6E6A] mt-0.5">
              From {kitchenAddress} to {destinationAddress}
            </p>
          </div>
        </div>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white border border-[#DCDCD7] text-xs font-medium text-[#111111] hover:border-[#111111] shrink-0"
        >
          <span>Open in Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E6E6E2] bg-white overflow-hidden">
      <div className="px-4 sm:px-5 py-3 border-b border-[#EFEFEC] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Navigation className="w-4 h-4 text-[#111111] shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#111111] truncate">
              {fulfillmentType === 'takeaway' ? 'Pickup Location Map' : 'Live Delivery Route'}
            </h3>
            <p className="text-[11px] text-[#6E6E6A] truncate">
              {fulfillmentType === 'takeaway' ? kitchenAddress : `Kitchen to ${destinationAddress}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          {summary && fulfillmentType === 'delivery' && (
            <div className="flex items-center gap-2 font-medium text-[#111111] tabular-nums">
              <span>{(summary.distanceMeters / 1000).toFixed(1)} km</span>
              <span className="text-[#C9C9C4]" aria-hidden="true">
                ·
              </span>
              <span>~{Math.max(3, Math.round(summary.durationMillis / 60000))} min drive</span>
            </div>
          )}
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#555552] hover:text-[#111111] font-medium"
          >
            <span>Open Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="relative h-[250px] sm:h-[330px] lg:h-[360px] w-full bg-[#F2F2EF]">
        <APIProvider apiKey={MAPS_API_KEY} language="en">
          <GoogleMap
            defaultCenter={DEFAULT_CENTER}
            defaultZoom={12}
            mapId="DEMO_MAP_ID"
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {fulfillmentType === 'delivery' ? (
              <RouteOverlay
                origin={kitchenAddress}
                destination={destinationAddress}
                status={status}
                onSummary={setSummary}
                onError={setRouteError}
              />
            ) : (
              <PickupPin address={kitchenAddress} />
            )}
          </GoogleMap>
        </APIProvider>

        {routeError && (
          <div className="absolute bottom-3 left-3 right-3 px-3.5 py-2 rounded-xl bg-white/95 border border-[#E6E6E2] text-xs text-[#444441] shadow-sm">
            {routeError}
          </div>
        )}
      </div>

      {fulfillmentType === 'delivery' && (
        <div className="px-5 py-2.5 bg-[#F8F8F6] border-t border-[#EFEFEC] flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-[#555552]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#111111]" />
            Restaurant Kitchen
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#6E6E6A]" />
            Delivery Destination
          </span>
          {status === 'out_for_delivery' && (
            <span className="inline-flex items-center gap-1.5 text-[#111111] font-medium">
              <Bike className="w-3.5 h-3.5" />
              Courier moving along route
            </span>
          )}
        </div>
      )}
    </div>
  );
}
