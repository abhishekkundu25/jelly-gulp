// Keeps the whole game for when there is no net. The page itself is asked for anew each time, so that a new version is
// seen at once, but not waited for longer than PATIENCE. Everything else has its version in its name.
const prefix = "jelly-gulp:" + self.registration.scope + ":";
const version = prefix + "VERSION";
const files = ["FILES"];
const PATIENCE = 2500;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(version)
    .then((cache) => cache.addAll(files.map((path) => new Request(path, { cache: "no-cache" }))))
    .then(() => self.skipWaiting()));
});

// The version before this one stays: a page of it may still be open, and fetches its files as one plays.
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith(prefix) && name !== version).slice(0, -1).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version), isPage = request.mode === "navigate";
    const kept = await cache.match(isPage ? "./" : request, { ignoreVary: true, ignoreSearch: isPage });
    // What you have become is only a picture for the loading screen, and is kept as soon as it is yours. So is the icon, and without a net nobody misses it.
    const isIcon = request.url.includes("/icon-");
    if ((isIcon || request.url.includes("/you/")) && !kept) return fetch(request).then((answer) => (answer.ok && cache.put(request, answer.clone()), answer)).catch((error) => { if (isIcon) return new Response(null, { status: 204 }); throw error; });
    if (!isPage) return kept || (await caches.match(request, { ignoreVary: true })) || fetch(request);
    const fresh = fetch(request, { cache: "no-cache" }).then((answer) => (answer.ok ? answer : Promise.reject(answer)));
    if (!kept) return fresh.catch((answer) => (answer instanceof Response ? answer : Response.error()));
    fresh.catch(() => {});
    return Promise.race([fresh, new Promise((done) => setTimeout(done, PATIENCE, kept))]).catch(() => kept);
  })());
});
