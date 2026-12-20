const cacheName = 'turaco-playground-v2'
const shell = [
  '/playground/', '/assets/ui.css', '/assets/site.css', '/assets/site.js', '/assets/hub.js', '/assets/model-list.js', '/assets/wave-player.js', '/assets/waveform.js', '/assets/playground.js',
  '/assets/favicon.png', '/assets/space-grotesk.woff2', '/assets/geist-latin.woff2', '/assets/jetbrains-mono.woff2',
  '/assets/fako-01.wav', '/assets/nano-00.mp3', '/assets/nano-01.mp3', '/assets/nano-02.mp3', '/assets/csm-0.mp3',
  '/engine/speech.worker.js', '/engine/assets.js', '/engine/model-cache.js', '/engine/wav.js',
  '/engine/playback.js', '/engine/synthesize.js', '/engine/phonon_tts.js', '/engine/phonon_tts_simd_bg.wasm',
]
const files = new Set(shell)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('turaco-playground-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !files.has(url.pathname)) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(async () => (await caches.open(cacheName)).match(url.pathname)))
    return
  }
  if (event.request.headers.has('Range')) {
    event.respondWith((async () => {
      const response = await (await caches.open(cacheName)).match(url.pathname)
      const range = event.request.headers.get('Range').match(/^bytes=(\d+)-(\d*)$/)
      if (!response || !range) return fetch(event.request)
      const body = await response.arrayBuffer()
      const start = Number(range[1])
      const end = range[2] ? Math.min(Number(range[2]), body.byteLength - 1) : body.byteLength - 1
      if (start > end) return new Response(null, {status:416,headers:{'Content-Range': `bytes */${body.byteLength}`}})
      return new Response(body.slice(start, end + 1), {status:206,headers:{
        'Content-Type': response.headers.get('Content-Type'),
        'Content-Range': `bytes ${start}-${end}/${body.byteLength}`,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes',
      }})
    })())
    return
  }
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
      try {
        const response = await fetch(event.request)
        if (response.ok) return response
      } catch { /* The full offline release is already cached. */ }
    }
    return (await cache.match(url.pathname)) || fetch(event.request)
  })())
})
