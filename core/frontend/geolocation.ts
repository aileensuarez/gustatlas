// Browser-provider adapter. Coordinates are rounded before the app uses them for a weather lookup.
export type NearbyPosition = { lat: number; lon: number };
export type LocationFailure = 'denied' | 'unavailable' | 'timeout' | 'unsupported';
type Provider = {
  getCurrentPosition: (success: (position: { coords: { latitude: number; longitude: number } }) => void,
    failure: (error: { code: number }) => void,
    options: { maximumAge: number; timeout: number; enableHighAccuracy: boolean }) => void;
};
export class LocationLookupError extends Error {
  readonly reason: LocationFailure;
  constructor(reason: LocationFailure) { super(reason); this.reason = reason; }
}
export function requestNearbyPosition(provider?: Provider): Promise<NearbyPosition> {
  if (!provider) return Promise.reject(new LocationLookupError('unsupported'));
  return new Promise((resolve, reject) => {
    try {
      provider.getCurrentPosition(position => {
        const { latitude, longitude } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
          reject(new LocationLookupError('unavailable')); return;
        }
        resolve({ lat: Math.round(latitude * 100) / 100, lon: Math.round(longitude * 100) / 100 });
      }, error => reject(new LocationLookupError(error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable')),
      { maximumAge: 600_000, timeout: 20_000, enableHighAccuracy: false });
    } catch { reject(new LocationLookupError('unavailable')); }
  });
}
