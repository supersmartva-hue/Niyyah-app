import { useState } from "react";
import { api } from "@/lib/api";

export interface GeoLocation {
  lat: number;
  lon: number;
  city: string;
  country: string;
}

export function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function detectLocation(): Promise<GeoLocation | null> {
    if (!navigator.geolocation) {
      const msg = "Geolocation is not supported by your browser.";
      setError(msg);
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 10000,
          maximumAge: 300_000,
        })
      );

      const { latitude: lat, longitude: lon } = pos.coords;

      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
        { headers: { "Accept-Language": "en", "User-Agent": "SalaatReminderApp/1.0" } }
      );
      if (!res.ok) throw new Error("Reverse geocoding failed");

      const geo = await res.json();
      const addr = geo.address ?? {};
      const city =
        addr.city || addr.town || addr.village || addr.municipality || addr.county || "Unknown";
      const country = addr.country || "Unknown";

      await api.patch("/api/profile", { latitude: lat, longitude: lon, city, country });

      return { lat, lon, city, country };
    } catch (err) {
      const msg =
        err instanceof GeolocationPositionError
          ? err.code === 1
            ? "Location access denied. Please enter city manually."
            : "Could not determine location. Please enter city manually."
          : "Failed to detect location. Please enter city manually.";
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { detectLocation, loading, error };
}
