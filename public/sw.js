// Ascend service worker: shows meal reminders and opens the app when one is tapped.
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "Ascend", {
      body: data.body,
      tag: data.tag,
      icon: "/icons/192.png",
      badge: "/icons/badge.png",
      data: { url: data.url || "/app/today" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
      const open = tabs.find((t) => t.url.startsWith(self.location.origin));
      return open ? open.navigate(url).then((t) => t && t.focus()) : self.clients.openWindow(url);
    }),
  );
});
