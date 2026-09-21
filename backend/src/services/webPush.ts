import webpush from "web-push";

export interface PushPayload {
  title: string;
  body: string;
  tag?: string;
  reminderId?: string;
  taskId?: string;
  isPrayer?: boolean;
  prayerName?: string;
  userId?: string;
  isDev?: boolean;
  sound?: string;     // "default" | "none" | "chime" | "ding"
  vibration?: boolean; // false = no vibrate
}

export function initWebPush(): void {
  const publicKey  = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const email      = process.env.VAPID_EMAIL ?? "mailto:admin@example.com";

  if (!publicKey || !privateKey) {
    console.warn("⚠️  VAPID keys not configured — push notifications disabled");
    return;
  }

  webpush.setVapidDetails(email, publicKey, privateKey);
  console.log("✅ Web push initialized");
}

export async function sendWebPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: PushPayload
): Promise<void> {
  if (!process.env.VAPID_PUBLIC_KEY) return;

  try {
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 } // 1-hour TTL
    );
  } catch (err: unknown) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 410 || status === 404) {
      throw Object.assign(new Error("Subscription expired"), { expired: true });
    }
    throw err;
  }
}
