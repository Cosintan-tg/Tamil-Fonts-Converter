import { ocrAssets, ocrDownloadBytes } from '@/features/converter/ocr/manifest';
import type { OcrProgress } from '@/features/converter/ocr/types';

type Asset = { path: string; bytes: number; sha256: string };

export async function matchesOcrAsset(data: ArrayBuffer, asset: Asset) {
  if (data.byteLength !== asset.bytes) return false;
  const digest = await crypto.subtle.digest('SHA-256', data);
  return (
    Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, '0')
    ).join('') === asset.sha256
  );
}

async function downloadAsset(asset: Asset, onBytes: (loaded: number) => void) {
  const response = await fetch(asset.path, {
    cache: 'reload',
    redirect: 'error',
  }).catch(() => undefined);
  if (!response?.ok || !response.body) {
    throw new Error(
      `Could not download ${asset.path.split('/').at(-1)}. Reconnect and try again.`
    );
  }
  const output = new Uint8Array(asset.bytes);
  const reader = response.body.getReader();
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (size + value.byteLength > output.length) {
        await reader.cancel();
        throw new Error('The OCR download has an unexpected size. Try again.');
      }
      output.set(value, size);
      size += value.byteLength;
      onBytes(size);
    }
  } finally {
    reader.releaseLock();
  }
  if (
    size !== output.length ||
    !(await matchesOcrAsset(output.buffer, asset))
  ) {
    throw new Error(
      'The OCR download did not pass its integrity check. Try again.'
    );
  }
  return output.buffer;
}

export async function loadOcrAssets(
  onProgress: (progress: OcrProgress) => void
) {
  const cache = await caches.open(ocrAssets.cache).catch(() => undefined);
  const output = new Map<keyof typeof ocrAssets.files, ArrayBuffer>();
  let loaded = 0;
  let lastUpdate = -Infinity;
  for (const key of Object.keys(
    ocrAssets.files
  ) as (keyof typeof ocrAssets.files)[]) {
    const asset = ocrAssets.files[key];
    const cached = await cache?.match(asset.path);
    let data = await cached?.arrayBuffer().catch(() => undefined);
    if (!data || !(await matchesOcrAsset(data, asset))) {
      if (cached) await cache?.delete(asset.path);
      data = await downloadAsset(asset, (bytes) => {
        const now = performance.now();
        if (now - lastUpdate < 100 && bytes !== asset.bytes) return;
        lastUpdate = now;
        onProgress({
          stage: 'download',
          loaded: loaded + bytes,
          total: ocrDownloadBytes,
        });
      });
      // A full storage quota still permits OCR in the current worker.
      await cache?.put(asset.path, new Response(data)).catch(() => undefined);
    }
    loaded += asset.bytes;
    output.set(key, data);
  }
  return {
    dictionary: output.get('dictionary')!,
    detection: output.get('detection')!,
    recognition: output.get('recognition')!,
    wasm: output.get('wasm')!,
  };
}

export async function hasOcrAssets() {
  if (typeof caches === 'undefined' || !(await caches.has(ocrAssets.cache))) {
    return false;
  }
  const cache = await caches.open(ocrAssets.cache);
  const entries = await Promise.all(
    Object.values(ocrAssets.files).map(({ path }) => cache.match(path))
  );
  return entries.every(Boolean);
}
