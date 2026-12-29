self.addEventListener("push", (event) => {
  const data = event.data?.json();
  event.waitUntil(
    self.registration.showNotification("alba", {
      body: data?.title || "Tienes un recordatorio",
      icon: self.registration.scope + "icon-192.png",
      tag: data?.tag,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients
      .matchAll({ type: "window" })
      .then((list) => list[0]?.focus() || clients.openWindow(self.registration.scope)),
  );
});
