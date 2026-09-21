import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { sendWebPush } from "../services/webPush";

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get("/vapid-public-key", (_req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY ?? "" });
});

notificationsRouter.get("/status", async (req: AuthedRequest, res) => {
  const subscription = await prisma.pushSubscription.findFirst({
    where: { userId: req.user!.id },
    select: { id: true },
  });
  res.json({ subscribed: Boolean(subscription) });
});

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
  userAgent: z.string().optional(),
});

notificationsRouter.post("/subscribe", async (req: AuthedRequest, res) => {
  const { endpoint, keys, userAgent } = subscriptionSchema.parse(req.body);

  const sub = await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { p256dh: keys.p256dh, auth: keys.auth, userAgent, userId: req.user!.id },
    create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent, userId: req.user!.id },
  });

  res.status(201).json({ id: sub.id });
});

notificationsRouter.delete("/subscribe", async (req: AuthedRequest, res) => {
  const { endpoint } = z.object({ endpoint: z.string() }).parse(req.body);
  await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: req.user!.id } });
  res.status(204).send();
});

notificationsRouter.post("/test", async (req: AuthedRequest, res) => {
  const subs = await prisma.pushSubscription.findMany({ where: { userId: req.user!.id } });

  if (subs.length === 0) {
    return res.status(400).json({
      error: "No push subscription found. Please enable notifications first.",
    });
  }

  const payload = {
    title: "🔔 Test Notification",
    body: "Niyyah push notifications are working correctly! ✓",
    tag: `test-${Date.now()}`,
    isDev: process.env.DEV_AUTH_BYPASS === "true",
    userId: req.user!.firebaseUid,
  };

  const deadSubs: string[] = [];
  let sent = 0;

  for (const sub of subs) {
    try {
      await sendWebPush(sub, payload);
      sent++;
    } catch (err: unknown) {
      if ((err as { expired?: boolean }).expired) {
        deadSubs.push(sub.endpoint);
      } else {
        console.error("[Test push] Failed:", err);
      }
    }
  }

  if (deadSubs.length > 0) {
    await prisma.pushSubscription.deleteMany({ where: { endpoint: { in: deadSubs } } });
  }

  if (sent === 0) {
    return res.status(500).json({
      error: "Push delivery failed. Check VAPID key configuration in the server console.",
    });
  }

  res.json({ sent, message: "Test notification sent!" });
});
