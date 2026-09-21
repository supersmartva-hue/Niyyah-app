import { api } from "./api";

let swRegistration: ServiceWorkerRegistration | null = null;

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    // Register the SW. vite-plugin-pwa compiles src/sw.ts → /sw.js.
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    swRegistration = reg;

    // Re-check for updates whenever the user switches back to the tab.
    // Without this, a long-lived pinned tab could run a stale SW indefinitely.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") reg.update().catch(() => {});
    });

    // If there's already a waiting worker (e.g. page reloaded after update),
    // notify the app immediately.
    if (reg.waiting) dispatchUpdateReady();

    // Watch for new workers installing after this page load.
    reg.addEventListener("updatefound", () => {
      const next = reg.installing;
      if (!next) return;
      next.addEventListener("statechange", () => {
        if (next.state === "installed" && navigator.serviceWorker.controller) {
          dispatchUpdateReady();
        }
      });
    });

    // When a new SW takes over, reload once so the page gets the new shell.
    // This is safe because we only call skipWaiting after the user acknowledges.
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      window.location.reload();
    });

    return reg;
  } catch (err) {
    console.warn("Service worker registration failed:", err);
    return null;
  }
}

/** Tell the app a new SW version is waiting — app can show a "refresh" toast. */
function dispatchUpdateReady() {
  window.dispatchEvent(new CustomEvent("sw-update-ready"));
}

/** Call this from a "New version available — click to reload" UI prompt. */
export function activatePendingSW(): void {
  swRegistration?.waiting?.postMessage({ type: "SKIP_WAITING" });
}

export function getNotificationPermission(): NotificationPermission {
  if (!("Notification" in window)) return "denied";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) return "denied";
  return Notification.requestPermission();
}

export async function subscribeToPush(): Promise<PushSubscription | null> {
  const permission = await requestNotificationPermission();
  if (permission !== "granted") return null;

  try {
    const { publicKey } = await api.get<{ publicKey: string }>("/api/notifications/vapid-public-key");
    if (!publicKey) return null;

    // Bug fix: use navigator.serviceWorker.ready instead of the registration
    // returned by register(). ready resolves only when a SW is fully ACTIVATED,
    // preventing the InvalidStateError that subscribe() throws on installing SWs.
    const reg = await navigator.serviceWorker.ready;
    swRegistration = reg;

    const existing = await reg.pushManager.getSubscription();
    if (existing) {
      // Bug fix: detect VAPID key rotation. If the existing subscription was
      // created with an old key, the push service returns 401/410. Unsubscribe
      // the stale entry and re-subscribe with the current key.
      const existingKey = existing.options?.applicationServerKey;
      const currentKeyBytes = urlBase64ToUint8Array(publicKey);
      const keysMatch =
        existingKey instanceof ArrayBuffer &&
        existingKey.byteLength === currentKeyBytes.byteLength &&
        new Uint8Array(existingKey).every((b, i) => b === currentKeyBytes[i]);

      if (keysMatch) {
        await sendSubscriptionToBackend(existing);
        return existing;
      }

      // Key mismatch — remove stale subscription from both browser and backend DB
      const staleJson = existing.toJSON();
      await api.delete("/api/notifications/subscribe", { endpoint: staleJson.endpoint }).catch(() => {});
      await existing.unsubscribe();
    }

    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as ArrayBuffer,
    });

    await sendSubscriptionToBackend(sub);
    return sub;
  } catch (err) {
    console.warn("Push subscription failed:", err);
    return null;
  }
}

export async function unsubscribeFromPush(): Promise<void> {
  try {
    const reg = swRegistration ?? (await navigator.serviceWorker.ready);
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const json = sub.toJSON();
      await api.delete("/api/notifications/subscribe", { endpoint: json.endpoint }).catch(() => {});
      await sub.unsubscribe();
    }
  } catch (err) {
    console.warn("Unsubscribe failed:", err);
  }
}

async function sendSubscriptionToBackend(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON();
  await api.post("/api/notifications/subscribe", {
    endpoint: json.endpoint,
    keys: json.keys,
    userAgent: navigator.userAgent,
  });
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
