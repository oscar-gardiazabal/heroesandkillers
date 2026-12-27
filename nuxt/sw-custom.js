// SKIP-WAITING FROM CODE
// https://developers.google.com/web/tools/workbox/guides/advanced-recipes
self.addEventListener("message", (event) => {
  if (!event.data) {
    return;
  }

  switch (event.data) {
    case "skipWaiting":
      console.log("skipWaiting");
      self.skipWaiting();
      break;
    default:
      // NOOP
      break;
  }
});

// https://medium.com/@sagarmaheshwary31/push-notifications-with-laravel-and-webpush-446884265aaa
self.addEventListener("push", function (e) {
  // console.log("sw listen push");

  const Notification = self.Notification;
  const registration = self.registration;

  if (!(Notification && Notification.permission === "granted")) {
    console.log("sw listen push !granted");
    //notifications aren't supported or permission not granted!
    return;
  }

  if (e.data) {
    // console.log("sw listen push e.data", e.data);
    const msg = e.data.json();
    console.log("sw listen push msg", msg);

    e.waitUntil(registration.showNotification(msg.title, {
      body: msg.body,
      icon: msg.icon,
      actions: msg.actions
    }));
  }
});

//https://stackoverflow.com/questions/39418545/chrome-push-notification-how-to-open-url-adress-after-click
self.addEventListener("notificationclick", function (event) {
  const clients = self.clients;
  console.log("notificationclick", event, event.notification, event.notification.data);

  const url = event.notification.data.url;
  if (!url) {
    return;
  }

  event.notification.close(); // Android needs explicit close.
  event.waitUntil(
    clients.matchAll({ type: "window" }).then(windowClients => {
      // Check if there is already a window/tab open with the target URL
      for (const client of windowClients) {
        // If so, just focus it.
        if (client.url === url && "focus" in client) {
          return client.focus();
        }
      }
      // If not, then open the target URL in a new window/tab.
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
}, false);

/*
RESOURCES:

https://developers.google.com/web/fundamentals/instant-and-offline/web-storage/offline-for-pwa
For the network resources necessary to load your app while offline, use the Cache API (part of service workers).
For all other data, use IndexedDB (with a promises wrapper).
*/