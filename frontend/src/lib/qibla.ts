/** Mecca coordinates */
const MECCA_LAT = 21.4225;
const MECCA_LON = 39.8262;

/** Calculate Qibla bearing (degrees clockwise from North) */
export function calculateQibla(userLat: number, userLon: number): number {
  const φ1 = (userLat * Math.PI) / 180;
  const φ2 = (MECCA_LAT * Math.PI) / 180;
  const Δλ = ((MECCA_LON - userLon) * Math.PI) / 180;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  const bearing = ((θ * 180) / Math.PI + 360) % 360;
  return Math.round(bearing);
}

/** Distance to Mecca in km */
export function distanceToMecca(userLat: number, userLon: number): number {
  const R = 6371;
  const φ1 = (userLat * Math.PI) / 180;
  const φ2 = (MECCA_LAT * Math.PI) / 180;
  const Δφ = ((MECCA_LAT - userLat) * Math.PI) / 180;
  const Δλ = ((MECCA_LON - userLon) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/** Cardinal direction label */
export function bearingToCardinal(bearing: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(bearing / 45) % 8];
}
