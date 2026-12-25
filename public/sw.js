// Offline support. The page registers this file as /sw.js?v=<build>, so every
// deployment installs a fresh copy of the two offline pages and the scripts,
// styles, and fonts they need, and then drops the previous copy.
//
// Only those files are ever stored. Every other page and every API response
// goes straight to the network, so nothing personal stays on the device.
const PREFIX = "medbl-";
const CACHE = `${PREFIX}offline-${new URL(self.location.href).searchParams.get("v") || "1"}`;
const PAGES = ["/offline", "/saved"];
const EXTRAS = ["/brand/medbl-lockup-horizontal-currentcolor.svg"];

// Next.js names its files in the HTML, both as full paths and, inside the
// streamed page data, relative to /_next/. The folders differ by host: Vercel
// serves /_next/static/immutable/chunks/, a local build /_next/static/chunks/.
function assetsIn(html) {
  const found = new Set();
  for (const match of html.matchAll(/(?:\/_next\/)?static\/[\w./~%@()+-]+\.(?:js|css|woff2)/g)) {
    found.add(match[0].startsWith("/") ? match[0] : `/_next/${match[0]}`);
  }
  return found;
}

async function precache() {
  const cache = await caches.open(CACHE);
  const assets = new Set(EXTRAS);
  await Promise.all(
    PAGES.map(async (path) => {
      // Without cookies: the stored page is the signed-out one.
      const response = await fetch(path, { credentials: "omit", cache: "no-store" });
      if (!response.ok || response.redirected) throw new Error(`Could not store ${path}`);
      for (const asset of assetsIn(await response.clone().text())) assets.add(asset);
      await cache.put(path, response);
    }),
  );
  // Pages without their scripts would be stored but dead. Keep the previous copy.
  if (![...assets].some((asset) => asset.endsWith(".js"))) throw new Error("No scripts found");
  await cache.addAll([...assets]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function openPage(request, url) {
  try {
    return await fetch(request);
  } catch {
    const page = await caches.match(url.pathname, { cacheName: CACHE });
    if (page) return page;
    const from = encodeURIComponent(url.pathname + url.search);
    return Response.redirect(`/offline?from=${from}`, 302);
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(openPage(request, url));
  } else if (url.pathname.startsWith("/_next/static/") || EXTRAS.includes(url.pathname)) {
    event.respondWith(
      fetch(request).catch(
        async () =>
          (await caches.match(url.pathname, { cacheName: CACHE })) ?? Response.error(),
      ),
    );
  }
});
