const CACHE_NAME = "uplix-shell-v1";
const OFFLINE_PAGE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.add(OFFLINE_PAGE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith("uplix-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key)),
    )),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(OFFLINE_PAGE)) ?? Response.error();
  }));
});

self.addEventListener("push", (event) => {
  let message = { title: "UPLIX reminder", body: "Open UPLIX for your daily check-in.", url: "/app/today" };
  try {
    const value = event.data?.json();
    if (value && typeof value === "object") {
      message = {
        title: typeof value.title === "string" ? value.title : message.title,
        body: typeof value.body === "string" ? value.body : message.body,
        url: typeof value.url === "string" && value.url.startsWith("/app/") ? value.url : message.url,
      };
    }
  } catch {
    // Invalid payloads fall back to the generic, data-free reminder.
  }
  event.waitUntil(self.registration.showNotification(message.title, {
    body: message.body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: { url: message.url },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data?.url;
  const target = new URL(typeof path === "string" && path.startsWith("/app/") ? path : "/app/today", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((windowClient) => windowClient.url.startsWith(self.location.origin));
    if (existing) {
      await existing.focus();
      if ("navigate" in existing) await existing.navigate(target);
      return;
    }
    await self.clients.openWindow(target);
  })());
});
