self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Intentionally leave requests network managed so authentication, APIs,
// signed links, and deployment caching keep their existing behavior.
self.addEventListener('fetch', () => {})
