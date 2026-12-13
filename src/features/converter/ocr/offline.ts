import { ocrAssets, pdfAssetBase } from '@/features/converter/ocr/manifest';

export async function hasOcrShell() {
  if (typeof caches === 'undefined' || !navigator.serviceWorker) return false;
  const entry = await caches.match('/ocr', { cacheName: ocrAssets.shellCache });
  const pdf = await caches.match(pdfAssetBase + 'pdf.min.mjs', {
    cacheName: ocrAssets.shellCache,
  });
  const scope = await navigator.serviceWorker.getRegistration('/ocr');
  return Boolean(entry && pdf && scope?.active);
}

export async function prepareOcrShell() {
  if (!navigator.serviceWorker || process.env.NODE_ENV === 'development')
    return false;
  // A network error must not invalidate a previously prepared offline shell.
  const saved = await hasOcrShell();
  if (saved && !navigator.onLine) return true;
  try {
    const registration = await navigator.serviceWorker.register(
      ocrAssets.serviceWorker,
      {
        scope: '/ocr',
      }
    );
    const worker =
      registration.installing ?? registration.waiting ?? registration.active;
    if (!worker) return saved;
    if (worker.state !== 'activated') {
      const activated = await new Promise<boolean>((resolve) => {
        const finish = (success: boolean) => {
          clearTimeout(timeout);
          worker.removeEventListener('statechange', check);
          resolve(success);
        };
        const check = () => {
          if (worker.state === 'activated' || worker.state === 'redundant') {
            finish(worker.state === 'activated');
          }
        };
        const timeout = setTimeout(() => finish(false), 15_000);
        worker.addEventListener('statechange', check);
        check();
      });
      if (!activated) return saved;
    }
    const channel = new MessageChannel();
    return await new Promise<boolean>((resolve) => {
      const finish = (success: boolean) => {
        clearTimeout(timeout);
        channel.port1.close();
        resolve(success || saved);
      };
      const timeout = setTimeout(() => finish(false), 60_000);
      channel.port1.onmessage = (event: MessageEvent<boolean>) =>
        finish(event.data);
      worker.postMessage('prepare-ocr-shell', [channel.port2]);
    });
  } catch {
    return saved;
  }
}
