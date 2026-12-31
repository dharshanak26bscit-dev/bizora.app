const CACHE_NAME = "bizora-v1.0.0";
const ASSETS = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "auth.html",
  "auth.css",
  "auth.js",
  "request.html",
  "request.css",
  "request.js",
  "requests.html",
  "requests.css",
  "requests.js",
  "messages.html",
  "messages.css",
  "messages.js",
  "notifications.html",
  "notifications.css",
  "notifications.js",
  "board.html",
  "board.css",
  "board.js",
  "track.html",
  "track.css",
  "track.js",
  "categories.html",
  "categories.css",
  "categories.js",
  "admin.html",
  "admin.css",
  "admin.js",
  "teams.html",
  "teams.css",
  "teams.js",
  "comments.html",
  "comments.css",
  "comments.js",
  "timeline.html",
  "timeline.css",
  "timeline.js",
  "highlights.html",
  "highlights.css",
  "highlights.js",
  "duplicates.html",
  "duplicates.css",
  "duplicates.js",
  "resident-notifications.html",
  "resident-notifications.css",
  "resident-notifications.js",
  "unresolved.html",
  "unresolved.css",
  "unresolved.js",
  "daily-report.html",
  "daily-report.css",
  "daily-report.js",
  "feedback.html",
  "feedback.css",
  "feedback.js",
  "comm-history.html",
  "comm-history.css",
  "comm-history.js",
  "workload.html",
  "workload.css",
  "workload.js",
  "edit-request.html",
  "edit-request.css",
  "edit-request.js",
  "announcements.html",
  "announcements.css",
  "announcements.js",
  "bizora-hub.html",
  "bizora-hub.css",
  "bizora-hub.js",
  "bizora-db.js",
  "bizora-nav.js",
  "bizora-logo.svg",
  "manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return resp;
      }).catch(() => caches.match("index.html"));
    })
  );
});
