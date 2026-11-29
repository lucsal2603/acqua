/* Service worker minimo di Sipp: serve per mostrare le notifiche sul web
   (Chrome su Android e Safari su iPhone accettano solo questo metodo). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const recap = event.notification.data && event.notification.data.type === 'recap';
  const url = new URL(recap ? './?riepilogo=1' : './', self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          if (recap && 'navigate' in c) c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
