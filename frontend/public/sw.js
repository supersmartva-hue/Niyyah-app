// Dev-mode service worker — plain JS, no Workbox imports.
// Production: src/sw.ts (compiled by vite-plugin-pwa with Workbox precaching).
// This file is served statically by Vite dev server at /sw.js and is NOT
// processed by the plugin, so no self.__WB_MANIFEST injection happens here.

const APP_ORIGIN = self.location.origin;

// ── Lifecycle ─────────────────────────────────────────────────────────────────
// Skip the waiting phase immediately in dev — there's no user impact and it
// avoids the stale-SW problem when reloading after code changes.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
);

// ── Offline passthrough (dev has no precache) ──────────────────────────────
// Return network responses as-is; fall back to a simple offline page for
// navigation requests so the shell still loads when the dev server is down.
self.addEventListener("fetch", (event) => {
  // Let API requests always go to the network (never cache).
  if (event.request.url.includes("/api/")) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() =>
        new Response(
          "<html><body style='font-family:sans-serif;text-align:center;padding:2rem'>" +
            "<h2>Niyyah is offline</h2><p>Start the dev server to continue.</p>" +
            "</body></html>",
          { headers: { "Content-Type": "text/html" } }
        )
      )
    );
  }
});

// ── Controlled SW update ───────────────────────────────────────────────────
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

// ── Push notification handler ──────────────────────────────────────────────
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = { title: "Niyyah Reminder", body: event.data.text() };
  }

  const {
    title,
    body,
    tag,
    reminderId,
    taskId,
    isPrayer,
    prayerName,
    userId,
    isDev,
    sound,
    vibration,
  } = data;

  const actions = [];
  if (isPrayer) {
    actions.push(
      { action: "done", title: "✔ Done" },
      { action: "snooze10", title: "⏰ +10m" },
      { action: "snooze30", title: "⏰ +30m" }
    );
  } else if (reminderId) {
    actions.push(
      { action: "done", title: "✔ Done" },
      { action: "snooze5", title: "⏰ +5m" },
      { action: "snooze10", title: "⏰ +10m" },
      { action: "snooze15", title: "⏰ +15m" },
      { action: "snooze30", title: "⏰ +30m" }
    );
    if (taskId) actions.push({ action: "open_task", title: "📂 Open Task" });
  }

  const isSilent = sound === "none";

  const opts = {
    body: body || "",
    // Unique fallback tag prevents different notifications from replacing each other.
    // renotify only when the server explicitly sets a tag (e.g. same prayer re-sent).
    tag: tag || `niyyah-${Date.now()}`,
    renotify: !!tag,
    icon: "/icon-192.png",
    badge: "/badge-96.png",
    requireInteraction: true,
    silent: isSilent,
    actions,
    data: { reminderId, taskId, isPrayer, prayerName, userId, isDev },
  };

  // Spec violation fix: silent:true + vibrate simultaneously throws TypeError in Chrome.
  if (!isSilent && vibration !== false) {
    opts.vibrate = [200, 100, 200, 100, 200];
  }

  event.waitUntil(
    self.registration.showNotification(title || "Niyyah Reminder", opts)
  );
});

// ── Notification click handler ─────────────────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { action } = event;
  const { reminderId, taskId, isPrayer, userId, isDev } =
    event.notification.data || {};

  const headers = { "Content-Type": "application/json" };
  if (isDev) {
    headers["x-dev-uid"] = userId || "dev-user";
    headers["x-dev-email"] = "dev@niyyah.app";
  }

  // Bug fix: matchAll WITHOUT includeUncontrolled — navigate() throws
  // InvalidStateError on uncontrolled clients. Use openWindow() as fallback.
  function openApp(path) {
    return self.clients.matchAll({ type: "window" }).then((wins) => {
      const found = wins.find((w) => {
        try {
          return new URL(w.url).origin === APP_ORIGIN;
        } catch {
          return false;
        }
      });
      if (found && "navigate" in found) {
        return found.navigate(path).then((w) => { w && w.focus(); return w; });
      }
      return self.clients.openWindow(path);
    });
  }

  if (action === "open_task") { event.waitUntil(openApp("/app/tasks")); return; }
  if (!action)                { event.waitUntil(openApp(taskId ? "/app/tasks" : "/app")); return; }
  if (isPrayer && !reminderId) return;
  if (!reminderId)             { event.waitUntil(openApp("/app")); return; }

  const snoozeMap = {
    snooze5: "5_minutes",
    snooze10: "10_minutes",
    snooze15: "15_minutes",
    snooze30: "30_minutes",
  };

  let url = null;
  let reqBody;

  if (action === "done") {
    if (taskId) {
      event.waitUntil(openApp(`/app/tasks?completeTask=${encodeURIComponent(taskId)}`));
      return;
    }
    url = `/api/reminders/${reminderId}/complete`;
  } else if (snoozeMap[action]) {
    url = `/api/reminders/${reminderId}/snooze`;
    reqBody = JSON.stringify({ preset: snoozeMap[action] });
  } else {
    event.waitUntil(openApp("/app"));
    return;
  }

  event.waitUntil(
    fetch(url, { method: "POST", headers, body: reqBody }).catch(() => {
      // In dev there's no Background Sync queue — just log the failure.
      console.warn("[SW] Action request failed (offline?):", url);
    })
  );
});

self.addEventListener("notificationclose", () => {});
