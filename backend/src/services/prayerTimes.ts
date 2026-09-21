const ALADHAN_CITY_URL = "https://api.aladhan.com/v1/timingsByCity";
const ALADHAN_COORDS_URL = "https://api.aladhan.com/v1/timings";

export const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof PRAYER_NAMES)[number];

export interface PrayerSchedule {
  date: string;
  timings: Record<PrayerName, string>;
}

export interface NextPrayerInfo {
  name: PrayerName;
  time: string;
  at: Date;
  countdownSeconds: number;
}

export async function fetchPrayerTimes(
  city: string,
  country: string,
  method: number = 3
): Promise<PrayerSchedule> {
  const url = new URL(ALADHAN_CITY_URL);
  url.searchParams.set("city", city);
  url.searchParams.set("country", country);
  url.searchParams.set("method", String(method));

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`AlAdhan API error: ${res.status}`);

  const json = (await res.json()) as {
    data: { timings: Record<string, string>; date: { readable: string } };
  };

  const timings = Object.fromEntries(
    PRAYER_NAMES.map((name) => [name, json.data.timings[name]])
  ) as Record<PrayerName, string>;

  return { date: json.data.date.readable, timings };
}

export async function fetchPrayerTimesByCoords(
  lat: number,
  lon: number,
  method: number = 3
): Promise<PrayerSchedule> {
  const now = new Date();
  const dateStr = `${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()}`;
  const url = new URL(`${ALADHAN_COORDS_URL}/${dateStr}`);
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("method", String(method));

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`AlAdhan API error: ${res.status}`);

  const json = (await res.json()) as {
    data: { timings: Record<string, string>; date: { readable: string } };
  };

  const timings = Object.fromEntries(
    PRAYER_NAMES.map((name) => [name, json.data.timings[name]])
  ) as Record<PrayerName, string>;

  return { date: json.data.date.readable, timings };
}

export function computeNextPrayer(schedule: PrayerSchedule, now: Date = new Date()): NextPrayerInfo | null {
  for (const name of PRAYER_NAMES) {
    const at = parseTimeToday(schedule.timings[name], now);
    if (at.getTime() > now.getTime()) {
      return {
        name,
        time: schedule.timings[name],
        at,
        countdownSeconds: Math.round((at.getTime() - now.getTime()) / 1000),
      };
    }
  }
  return null;
}

function parseTimeToday(hhmm: string, reference: Date): Date {
  const [hours, minutes] = hhmm.split(":").map(Number);
  const result = new Date(reference);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export const CALCULATION_METHODS: Record<string, number> = {
  MWL: 3,
  ISNA: 2,
  Egyptian: 5,
  UmmAlQura: 4,
  Karachi: 1,
  Tehran: 7,
  Jafari: 0,
};
