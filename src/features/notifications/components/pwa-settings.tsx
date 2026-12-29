"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { removePushSubscription, savePushSubscription } from "../actions";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function decodeApplicationKey(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = window.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function subscribeInstalled(callback: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    media.removeEventListener("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function getInstalledSnapshot() {
  const safariNavigator = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || safariNavigator.standalone === true;
}

export function PwaSettings() {
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const installed = useSyncExternalStore(subscribeInstalled, getInstalledSnapshot, () => false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.ready.then(async (registration) => {
        setPushEnabled(Boolean(await registration.pushManager.getSubscription()));
      }).catch(() => setMessage("Notifications aren’t available in this browser."));
    }
    return () => window.removeEventListener("beforeinstallprompt", onInstallPrompt);
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  async function enablePush() {
    setMessage("");
    const applicationKey = process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY;
    if (!applicationKey) { setMessage("Push reminders need a public key configured on the deployment first."); return; }
    if (!("Notification" in window) || !("PushManager" in window)) {
      setMessage("Push reminders aren’t supported by this browser. Try an installed copy in Safari or Chrome.");
      return;
    }
    setPending(true);
    try {
      const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (permission !== "granted") { setMessage("Allow notifications in your browser settings to enable reminders."); return; }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeApplicationKey(applicationKey) as BufferSource,
      });
      const keys = subscription.toJSON().keys;
      if (!subscription.endpoint || !keys?.p256dh || !keys.auth) {
        await subscription.unsubscribe();
        setMessage("The browser returned an incomplete push subscription. Try again.");
        return;
      }
      const result = await savePushSubscription({ endpoint: subscription.endpoint, p256dh: keys.p256dh, auth: keys.auth });
      if (!result.ok) { await subscription.unsubscribe(); setMessage(result.error); return; }
      setPushEnabled(true);
      setMessage("Daily reminders are on for this device.");
    } catch {
      setMessage("Reminders could not be enabled. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  async function disablePush() {
    setMessage("");
    setPending(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const result = await removePushSubscription({ endpoint: subscription.endpoint });
        if (!result.ok) { setMessage(result.error); return; }
        await subscription.unsubscribe();
      }
      setPushEnabled(false);
      setMessage("Daily reminders are off for this device.");
    } catch {
      setMessage("Reminders could not be disabled. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className="pwa-settings">
    <div className="pwa-setting-row"><div><strong>Install UPLIX</strong><p>Add the app to your home screen for a focused, app-like view.</p></div>{installed ? <span className="pwa-state">Installed</span> : installPrompt ? <button className="secondary-button" type="button" onClick={install}>Install app</button> : <details className="pwa-install-help"><summary>Install help</summary><p>On iPhone or iPad, open this site in Safari, tap Share, then choose Add to Home Screen. In Chrome, use the browser menu and choose Install app.</p></details>}</div>
    <div className="pwa-setting-row"><div><strong>Daily reminder</strong><p>A private reminder to open Today. It never includes your workspace data.</p></div><button className="secondary-button" type="button" onClick={pushEnabled ? disablePush : enablePush} disabled={pending}>{pending ? "Saving…" : pushEnabled ? "Turn off" : "Turn on"}</button></div>
    {message && <p className="pwa-settings-message" role="status">{message}</p>}
  </div>;
}
