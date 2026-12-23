"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export default function PushNotificationButton() {
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subscribe() {
    setError(null);
    setBusy(true);

    try {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        throw new Error("Notifications are not supported in this browser.");
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        throw new Error("Push notifications are not configured.");
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error("Notification permission was denied.");
      }

      const registration = await navigator.serviceWorker.register(
        "/service-worker.js",
      );
      await waitForActiveServiceWorker(registration);
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey).buffer as ArrayBuffer,
        }));

      await api.subscribeToPush(subscription.toJSON());
      setEnabled(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not enable notifications.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={subscribe} disabled={busy || enabled}>
        {busy ? "Enabling…" : enabled ? "Notifications enabled" : "Enable notifications"}
      </button>
      {error && <span className="push-notification-error" role="alert">{error}</span>}
    </>
  );
}

function waitForActiveServiceWorker(
  registration: ServiceWorkerRegistration,
): Promise<void> {
  if (registration.active?.state === "activated") {
    return Promise.resolve();
  }

  const worker =
    registration.installing ?? registration.waiting ?? registration.active;
  if (!worker) {
    return Promise.reject(
      new Error("The service worker is not active. Please reload and try again."),
    );
  }

  return new Promise((resolve, reject) => {
    const cleanup = () => worker.removeEventListener("statechange", onStateChange);
    const onStateChange = () => {
      if (registration.active?.state === "activated") {
        cleanup();
        resolve();
      } else if (worker.state === "redundant") {
        cleanup();
        reject(new Error("The service worker failed to activate. Please reload and try again."));
      }
    };

    worker.addEventListener("statechange", onStateChange);
    onStateChange();
  });
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);

  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}
