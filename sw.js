/* Muse Kontrol Paneli — service worker (Web Push) */
self.addEventListener('install', function (event) { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  var title = data.title || 'Muse Panel';
  var options = {
    body: data.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    silent: !!data.silent,
    data: { url: data.url || 'panel.html' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || 'panel.html';
  /* Toplantı bildirimi: URL panel kökenlidir ve #toplanti işareti taşır.
     Panel penceresini bu URL ile aç/getir; ofise zıplatmayı panelin kendisi
     yapar (iOS'ta başka kökene openWindow güvenilmez, ana sayfaya düşülür). */
  if (url.indexOf('#toplanti') >= 0) {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
        for (var i = 0; i < list.length; i++) {
          var c = list[i];
          if ('navigate' in c) {
            var p = null;
            try { p = c.navigate(url); } catch (e) {}
            if (p && typeof p.then === 'function') {
              return p.then(function () { if ('focus' in c) return c.focus(); })
                      .catch(function () { if (clients.openWindow) return clients.openWindow(url); });
            }
            if ('focus' in c) return c.focus();
          }
        }
        if (clients.openWindow) return clients.openWindow(url);
      })
    );
    return;
  }
  var crossOrigin = false;
  try {
    var u = new URL(url, self.location.href);
    crossOrigin = u.origin !== self.location.origin;
  } catch (e) {}
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      if (crossOrigin) {
        /* Farklı kökenli bağlantı (örn. toplantı bildirimi -> Bizim Ofis):
           panel penceresini ezmeden yeni pencerede aç. */
        if (clients.openWindow) return clients.openWindow(url);
      }
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if ('focus' in c) {
          if ('navigate' in c) { try { c.navigate(url); } catch (e) {} }
          return c.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
