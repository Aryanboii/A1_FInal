// A1 CRM service worker: lets the CRM open (and show the last saved leads) even with no internet.
// It caches only the CRM page, its CSS/JS and icons. API calls (/api/*) are never cached.
const C = "a1crm-v3";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (!(u.pathname === "/crm" || u.pathname === "/crm.html" || /^\/assets\/(css|js)\/crm-/.test(u.pathname) || u.pathname.startsWith("/assets/img/crm-icon") || u.pathname === "/crm.webmanifest")) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true })));
});
