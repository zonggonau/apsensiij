// Service worker disabled - PWA has been removed
// This file prevents 404 errors from cached browser requests
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', () => {
  self.clients.matchAll().then(clients => {
    clients.forEach(client => {
      // Unregister this service worker
      if (client.url && client.url.includes(self.registration.scope)) {
        client.navigate(client.url);
      }
    });
  });
  return self.registration.unregister();
});
