import { ocrAssets } from '@/features/converter/ocr/manifest';

export async function hasOcrShell() {
  if (typeof caches === 'undefined' || !navigator.serviceWorker) return false;
  if (!(await caches.has(ocrAssets.shellCache))) return false;
  const cache = await caches.open(ocrAssets.shellCache);
  const index = await cache.match(ocrAssets.shellIndex);
  const paths: unknown = await index?.json().catch(() => null);
  if (!Array.isArray(paths) || !paths.includes(ocrAssets.worker)) return false;
  const [scope, entries] = await Promise.all([
    navigator.serviceWorker.getRegistration('/ocr'),
    cache.keys(),
  ]);
  const urls = new Set(entries.map(({ url }) => url));
  return Boolean(
    scope?.active &&
    ['/ocr', ...paths].every(
      (path) =>
        typeof path === 'string' &&
        urls.has(new URL(path, location.origin).href)
    )
  );
}

export async function prepareOcrShell(signal: AbortSignal) {
  if (!navigator.serviceWorker || process.env.NODE_ENV === 'development')
    return false;
  // A network error must not invalidate a previously prepared offline shell.
  const saved = await hasOcrShell().catch(() => false);
  signal.throwIfAborted();
  if (saved && !navigator.onLine) return true;
  try {
    const registration = await navigator.serviceWorker.register(
      ocrAssets.serviceWorker,
      {
        scope: '/ocr',
      }
    );
    signal.throwIfAborted();
    const worker =
      registration.installing ?? registration.waiting ?? registration.active;
    if (!worker) return saved;
    if (worker.state !== 'activated') {
      const activated = await new Promise<boolean>((resolve) => {
        const finish = (success: boolean) => {
          clearTimeout(timeout);
          worker.removeEventListener('statechange', check);
          signal.removeEventListener('abort', cancel);
          resolve(success);
        };
        const check = () => {
          if (worker.state === 'activated' || worker.state === 'redundant') {
            finish(worker.state === 'activated');
          }
        };
        const timeout = setTimeout(() => finish(false), 15_000);
        const cancel = () => finish(false);
        signal.addEventListener('abort', cancel, { once: true });
        worker.addEventListener('statechange', check);
        check();
      });
      if (!activated) return saved;
    }
    const channel = new MessageChannel();
    return await new Promise<boolean>((resolve) => {
      const finish = (success: boolean) => {
        clearTimeout(timeout);
        signal.removeEventListener('abort', cancel);
        channel.port1.close();
        resolve(success || saved);
      };
      const cancel = () => {
        channel.port1.postMessage('cancel');
        finish(false);
      };
      const timeout = setTimeout(cancel, 60_000);
      signal.addEventListener('abort', cancel, { once: true });
      channel.port1.onmessage = (event: MessageEvent<boolean>) =>
        finish(event.data);
      worker.postMessage('prepare-ocr-shell', [channel.port2]);
    });
  } catch {
    return saved;
  }
}
