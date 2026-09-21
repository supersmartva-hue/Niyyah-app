import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { registerServiceWorker, subscribeToPush } from "@/lib/notifications";

// Register the SW on every page load.
// If notification permission is already granted, immediately verify/re-save
// the push subscription — this is critical for returning users whose subscription
// may have become stale since their last session.
registerServiceWorker()
  .then((reg) => {
    // Only attempt subscription when registration actually succeeded
    if (!reg) return;
    if ("Notification" in window && Notification.permission === "granted") {
      subscribeToPush().catch(() => {});
    }
  })
  .catch(() => {});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
