/// <reference no-default-lib="true"/>
/// <reference lib="ES2022"/>
/// <reference lib="WebWorker"/>

import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { Queue } from 'workbox-background-sync'

const APP_ORIGIN = self.location.origin

// ── Precaching ─────────────────────────────────────────────────────────────────
// self.__WB_MANIFEST is replaced by vite-plugin-pwa at build time with every
// Vite-hashed asset URL. Workbox manages cache versioning automatically.
// cleanupOutdatedCaches() removes stale entries from previous deploys.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
precacheAndRoute((self as any).__WB_MANIFEST || [])
cleanupOutdatedCaches()

// ── SPA navigation fallback ────────────────────────────────────────────────────
// Every navigation request (except /api/) returns the precached index.html.
// React Router then handles client-side routing, so all /app/* routes work offline.
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//, /\/sw\.js$/],
  })
)

// ── Offline action queue (Background Sync) ─────────────────────────────────────
// Notification click actions (done / snooze) that fail because the device is
// offline are stored here and replayed automatically when connectivity returns.
const actionQueue = new Queue('niyyah-actions', { maxRetentionTime: 24 * 60 })

// ── Controlled SW update ───────────────────────────────────────────────────────
// The app sends SKIP_WAITING only after prompting the user to reload, avoiding
// the mid-session ChunkLoadError that unconditional skipWaiting() causes.
self.addEventListener('message', (event: MessageEvent) => {
  if ((event.data as { type?: string })?.type === 'SKIP_WAITING') self.skipWaiting()
})

// ── Push notification handler ──────────────────────────────────────────────────
self.addEventListener('push', (event: PushEvent) => {
  if (!event.data) return

  type PushData = {
    title?: string; body?: string; tag?: string
    reminderId?: string; taskId?: string
    isPrayer?: boolean; prayerName?: string
    userId?: string; isDev?: boolean
    sound?: string; vibration?: boolean
  }

  let data: PushData
  try { data = event.data.json() as PushData }
  catch { data = { title: 'Niyyah Reminder', body: event.data.text() } }

  const {
    title, body, tag, reminderId, taskId,
    isPrayer, prayerName, userId, isDev, sound, vibration,
  } = data

  const actions: NotificationAction[] = []
  if (isPrayer) {
    actions.push(
      { action: 'done',     title: '✔ Done' },
      { action: 'snooze10', title: '⏰ +10m' },
      { action: 'snooze30', title: '⏰ +30m' },
    )
  } else if (reminderId) {
    actions.push(
      { action: 'done',     title: '✔ Done' },
      { action: 'snooze5',  title: '⏰ +5m' },
      { action: 'snooze10', title: '⏰ +10m' },
      { action: 'snooze15', title: '⏰ +15m' },
      { action: 'snooze30', title: '⏰ +30m' },
    )
    if (taskId) actions.push({ action: 'open_task', title: '📂 Open Task' })
  }

  const isSilent = sound === 'none'

  const opts: NotificationOptions = {
    body: body || '',
    // Unique fallback tag prevents different notifications from replacing each other.
    // renotify only when the server explicitly sets a tag (e.g. same prayer re-sent).
    tag: tag || `niyyah-${Date.now()}`,
    renotify: !!tag,
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    requireInteraction: true,
    silent: isSilent,
    actions,
    data: { reminderId, taskId, isPrayer, prayerName, userId, isDev },
  }

  // Spec violation fix: silent:true + vibrate simultaneously throws TypeError in Chrome.
  // Only set vibrate when the notification is NOT silent.
  if (!isSilent && vibration !== false) {
    opts.vibrate = [200, 100, 200, 100, 200]
  }

  event.waitUntil(self.registration.showNotification(title || 'Niyyah Reminder', opts))
})

// ── Notification click handler ─────────────────────────────────────────────────
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close()
  const { action } = event
  const { reminderId, taskId, isPrayer, userId, isDev } =
    (event.notification.data || {}) as {
      reminderId?: string; taskId?: string; isPrayer?: boolean
      userId?: string; isDev?: boolean
    }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (isDev) {
    headers['x-dev-uid'] = userId || 'dev-user'
    headers['x-dev-email'] = 'dev@niyyah.app'
  }

  // Bug fix: matchAll WITHOUT includeUncontrolled — navigate() throws
  // InvalidStateError on uncontrolled clients (tabs predating SW activation).
  // Use openWindow() as the universal fallback instead of focus().
  function openApp(path: string): Promise<WindowClient | null> {
    return self.clients.matchAll({ type: 'window' }).then((wins) => {
      const found = wins.find((w) => {
        try { return new URL(w.url).origin === APP_ORIGIN } catch { return false }
      })
      if (found && 'navigate' in found) {
        return (found as WindowClient).navigate(path).then((w) => { w?.focus(); return w })
      }
      return self.clients.openWindow(path)
    })
  }

  if (action === 'open_task')  { event.waitUntil(openApp('/app/tasks')); return }
  if (!action)                  { event.waitUntil(openApp(taskId ? '/app/tasks' : '/app')); return }
  if (isPrayer && !reminderId) return
  if (!reminderId)              { event.waitUntil(openApp('/app')); return }

  const snoozeMap: Record<string, string> = {
    snooze5: '5_minutes', snooze10: '10_minutes',
    snooze15: '15_minutes', snooze30: '30_minutes',
  }

  let url: string | null = null
  let reqBody: string | undefined

  if (action === 'done') {
    if (taskId) {
      event.waitUntil(openApp(`/app/tasks?completeTask=${encodeURIComponent(taskId)}`))
      return
    }
    url = `/api/reminders/${reminderId}/complete`
  } else if (snoozeMap[action]) {
    url = `/api/reminders/${reminderId}/snooze`
    reqBody = JSON.stringify({ preset: snoozeMap[action] })
  } else {
    event.waitUntil(openApp('/app'))
    return
  }

  const req = new Request(url, { method: 'POST', headers, body: reqBody })

  // Bug fix: queue failed requests for Background Sync instead of silently
  // dropping them — ensures done/snooze actions are never lost when offline.
  event.waitUntil(
    fetch(req.clone()).catch(() => actionQueue.pushRequest({ request: req }))
  )
})

self.addEventListener('notificationclose', () => {})
