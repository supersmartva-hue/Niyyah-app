/** Returns the Hijri date string for a given Gregorian date using Intl API */
export function toHijriDate(date: Date = new Date()): {
  day: number;
  month: number;
  year: number;
  monthName: string;
  formatted: string;
} {
  const hijriFormatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const parts = hijriFormatter.formatToParts(date);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 0);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 0);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? 0);
  const monthName = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "long" }).format(date);

  return {
    day,
    month,
    year,
    monthName,
    formatted: `${day} ${monthName} ${year} AH`,
  };
}

/** Returns the Arabic month name for Hijri month number (1-12) */
export const HIJRI_MONTHS = [
  "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
  "Jumada al-Awwal", "Jumada al-Thani", "Rajab", "Sha'ban",
  "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah",
];

/** Check if current month is Ramadan (month 9 in Hijri) */
export function isRamadan(date: Date = new Date()): boolean {
  const { month } = toHijriDate(date);
  return month === 9;
}

/** Get days remaining in Ramadan (0 if not Ramadan) */
export function getRamadanInfo(date: Date = new Date()): {
  isRamadan: boolean;
  dayOfRamadan: number;
  daysRemaining: number;
} {
  const hijri = toHijriDate(date);
  if (hijri.month !== 9) {
    return { isRamadan: false, dayOfRamadan: 0, daysRemaining: 0 };
  }
  // Ramadan has 29 or 30 days
  const daysRemaining = 30 - hijri.day;
  return { isRamadan: true, dayOfRamadan: hijri.day, daysRemaining };
}
