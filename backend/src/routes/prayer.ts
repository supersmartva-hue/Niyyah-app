import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import {
  CALCULATION_METHODS,
  computeNextPrayer,
  fetchPrayerTimes,
  fetchPrayerTimesByCoords,
} from "../services/prayerTimes";

export const prayerRouter = Router();

prayerRouter.use(requireAuth);

prayerRouter.get("/times", async (req: AuthedRequest, res) => {
  const { city, country, method, lat, lon } = req.query as Record<string, string | undefined>;
  const methodId = method ? (CALCULATION_METHODS[method] ?? Number(method)) : undefined;

  let schedule;
  if (lat && lon) {
    schedule = await fetchPrayerTimesByCoords(Number(lat), Number(lon), methodId);
  } else if (city && country) {
    schedule = await fetchPrayerTimes(city, country, methodId);
  } else {
    return res.status(400).json({ error: "Provide city+country or lat+lon" });
  }

  const nextPrayer = computeNextPrayer(schedule);
  res.json({ schedule, nextPrayer });
});

prayerRouter.get("/settings", async (req: AuthedRequest, res) => {
  const settings = await prisma.prayerSettings.upsert({
    where: { userId: req.user!.id },
    update: {},
    create: { userId: req.user!.id },
  });
  res.json(settings);
});

const settingsSchema = z.object({
  enabled: z.boolean().optional(),
  calculationMethod: z.string().optional(),
  notificationType: z.enum(["silent", "sound"]).optional(),
  reminderOffsetMinutes: z.number().int().min(0).max(60).optional(),
  timeFormat: z.enum(["12h", "24h"]).optional(),
  repeatEnabled: z.boolean().optional(),
  repeatIntervalMinutes: z.number().int().min(1).max(60).optional(),
  maxRetries: z.number().int().min(0).max(10).optional(),
  snoozeDuration: z.number().int().min(1).max(60).optional(),
  vibrationEnabled: z.boolean().optional(),
  autoUpdateEnabled: z.boolean().optional(),
});

prayerRouter.patch("/settings", async (req: AuthedRequest, res) => {
  const data = settingsSchema.parse(req.body);
  const settings = await prisma.prayerSettings.upsert({
    where: { userId: req.user!.id },
    update: data,
    create: { userId: req.user!.id, ...data },
  });
  res.json(settings);
});
