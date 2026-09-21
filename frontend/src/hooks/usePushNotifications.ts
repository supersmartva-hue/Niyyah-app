import { getNotificationPermission, subscribeToPush, unsubscribeFromPush } from "@/lib/notifications";
import { useCallback, useEffect, useState } from "react";

export type PushStatus = "unsupported" | "default" | "granted" | "denied";

export function usePushNotifications() {
  const [status, setStatus] = useState<PushStatus>("default");
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setStatus("unsupported");
      return;
    }
    const current = getNotificationPermission() as PushStatus;
    setStatus(current);
    // If the user already granted permission in a previous session, silently
    // re-register the push subscription with the backend so notifications keep
    // working even if the backend DB was reset or the subscription expired.
    if (current === "granted") {
      subscribeToPush().catch(() => {});
    }
  }, []);

  const subscribe = useCallback(async () => {
    setSubscribing(true);
    try {
      const sub = await subscribeToPush();
      setStatus(sub ? "granted" : (getNotificationPermission() as PushStatus));
      return sub;
    } finally {
      setSubscribing(false);
    }
  }, []);

  const unsubscribe = useCallback(async () => {
    await unsubscribeFromPush();
    setStatus("default");
  }, []);

  return { status, subscribing, subscribe, unsubscribe };
}
