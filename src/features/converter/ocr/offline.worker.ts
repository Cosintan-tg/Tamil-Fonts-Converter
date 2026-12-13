/// <reference lib="webworker" />

import { ocrAssets, pdfAssetBase } from '@/features/converter/ocr/manifest';

const worker = self as unknown as ServiceWorkerGlobalScope;
const page = '/ocr';

worker.addEventListener('install', (event) =>
  event.waitUntil(worker.skipWaiting())
);
worker.addEventListener('activate', (event) =>
  event.waitUntil(worker.clients.claim())
);

function isShellAsset(path: string) {
  return (
    path.startsWith('/_next/static/') ||
    path.startsWith(pdfAssetBase) ||
    path === ocrAssets.worker ||
    path === '/favicon/favicon-32x32.png'
  );
}

async function saveShell() {
  const response = await fetch(page, { cache: 'reload', redirect: 'error' });
  if (!response.ok)
    throw new Error('Could not load the OCR page for offline use.');
  const html = await response.clone().text();
  const cache = await caches.open(ocrAssets.shellCache);
  const pdfManifest = pdfAssetBase + 'assets.json';
  const previous = await cache.match(page);
  if (
    previous &&
    (await previous.text()) === html &&
    (await cache.match(pdfManifest)) &&
    (await cache.match(pdfAssetBase + 'pdf.min.mjs'))
  )
    return;
  const paths = new Set(
    Array.from(
      html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g),
      ([, path]) => path
    )
  );
  if (!paths.size) throw new Error('Could not find the OCR page assets.');
  paths.add(ocrAssets.worker);
  paths.add('/favicon/favicon-32x32.png');
  const pdfResponse = await fetch(pdfManifest);
  if (!pdfResponse.ok)
    throw new Error('Could not load the offline PDF reader manifest.');
  const pdfFiles: unknown = await pdfResponse.json();
  if (
    !Array.isArray(pdfFiles) ||
    !pdfFiles.every(
      (entry) =>
        typeof entry === 'string' &&
        /^[\w./-]+$/.test(entry) &&
        !entry.includes('..') &&
        !entry.startsWith('/')
    )
  )
    throw new Error('The offline PDF reader manifest is invalid.');
  paths.add(pdfManifest);
  for (const file of pdfFiles) paths.add(pdfAssetBase + file);
  await cache.addAll(
    Array.from(paths, (path) => new Request(path, { cache: 'reload' }))
  );
  // Commit the HTML only after the linked assets are available.
  await cache.put(page, response);
}

let saving: Promise<void> | undefined;
worker.addEventListener('message', (event) => {
  const reply = event.ports[0];
  if (event.data !== 'prepare-ocr-shell' || !reply) return;
  saving ??= saveShell().finally(() => {
    saving = undefined;
  });
  event.waitUntil(
    saving.then(
      () => reply.postMessage(true),
      () => reply.postMessage(false)
    )
  );
});

worker.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== worker.location.origin) return;
  const navigation = request.mode === 'navigate' && url.pathname === page;
  if (!navigation && !isShellAsset(url.pathname)) return;
  event.respondWith(
    (async () => {
      if (navigation) {
        try {
          const response = await fetch(request);
          if (response.ok || response.status < 500) return response;
        } catch {
          // Offline navigation uses the locally saved OCR document.
        }
        return (
          (await caches.match(page, { cacheName: ocrAssets.shellCache })) ??
          Response.error()
        );
      }
      // Turbopack production chunks are content-addressed. Revalidate the stable
      // worker entry online and use the saved copy when the network is unreachable.
      const cached = await caches.match(request, {
        cacheName: ocrAssets.shellCache,
      });
      if (cached && url.pathname !== ocrAssets.worker) return cached;
      try {
        const response = await fetch(request);
        return response.ok ? response : (cached ?? response);
      } catch {
        return cached ?? Response.error();
      }
    })()
  );
});
