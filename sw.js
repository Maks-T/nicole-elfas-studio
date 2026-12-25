const name = 'elfas-studio-shell-v1'
const shell = [
    '/apps/studio/',
    '/apps/studio/manifest.webmanifest',
    '/apps/studio/icon-192.png',
    '/apps/studio/icon-512.png',
]
self.addEventListener('install', (e) =>
    e.waitUntil(
        (async () => {
            const cache = await caches.open(name)
            await cache.addAll(shell)
            const html = await (await cache.match('/apps/studio/')).text()
            const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
                .map((x) => new URL(x[1], self.location))
                .filter(
                    (x) =>
                        x.origin === self.location.origin &&
                        x.pathname.startsWith('/apps/studio/assets/'),
                )
            await cache.addAll(assets.map((x) => x.href))
            await self.skipWaiting()
        })(),
    ),
)
self.addEventListener('activate', (e) =>
    e.waitUntil(
        (async () => {
            for (const key of await caches.keys())
                if (key.startsWith('elfas-studio-shell-') && key !== name) await caches.delete(key)
            await self.clients.claim()
        })(),
    ),
)
// Hashed bundles do not change under the same name.
const cacheFirst = (path) => ['/apps/studio/assets/'].some((p) => path.startsWith(p))
self.addEventListener('fetch', (e) => {
    const url = new URL(e.request.url)
    if (
        e.request.method !== 'GET' ||
        url.origin !== self.location.origin ||
        (!shell.includes(url.pathname) && !cacheFirst(url.pathname))
    )
        return
    e.respondWith(
        (async () => {
            const cache = await caches.open(name)
            if (cacheFirst(url.pathname)) {
                const stored = await cache.match(e.request)
                if (stored) return stored
            }
            try {
                const r = await fetch(e.request)
                if (r.ok) await cache.put(e.request, r.clone())
                return r
            } catch {
                return (
                    (await cache.match(e.request)) ||
                    (e.request.mode === 'navigate' ? await cache.match('/apps/studio/') : null) ||
                    Response.error()
                )
            }
        })(),
    )
})
