import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import { ocrAssets } from '@/features/converter/ocr/manifest';
import type {
  OcrRequest,
  OcrResponse,
  OcrResult,
  Rotation,
} from '@/features/converter/ocr/types';

const path = (name: string) =>
  fileURLToPath(new URL(`./fixtures/ocr/${name}`, import.meta.url));
const mixed = 'தமிழ் Tamil 2026';

test('extracts text locally, copies and downloads edits, and transfers Unicode to the existing converter', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const requests: string[] = [];
  page.on('request', (request) =>
    requests.push(`${request.method()} ${request.url()}`)
  );
  await page.goto('/');
  await page.getByRole('link', { name: 'Tamil OCR' }).click();
  await expect(page.getByRole('heading', { name: 'Tamil OCR' })).toBeVisible();
  expect(
    requests.some((url) => url.includes('.onnx') || url.includes('.wasm'))
  ).toBe(false);
  const input = page.getByLabel('Choose an image or PDF');
  await expect(input).toBeEnabled();
  await input.setInputFiles(path('mixed.png'));
  await expect(
    page.getByRole('img', { name: 'Selected image preview' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Extract text' }).click();
  const result = page.getByRole('textbox', { name: 'Extracted text' });
  await expect(result).toHaveValue(mixed);
  expect(
    requests
      .filter((request) => request.includes(' http'))
      .every((request) => request.startsWith('GET http://localhost:3219/'))
  ).toBe(true);
  await result.fill('கி கா க Tamil 2026');
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'கி கா க Tamil 2026'
  );
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download text' }).click(),
  ]);
  expect(await readFile((await download.path())!, 'utf8')).toBe(
    'கி கா க Tamil 2026'
  );
  await page.getByRole('button', { name: 'Send to converter' }).click();
  await expect(page).toHaveURL(/\/f\/Unicode\/t\/Bamini$/);
  await expect(
    page.getByRole('textbox', { name: 'Text to convert' })
  ).toHaveValue('கி கா க Tamil 2026');
  await page.getByRole('button', { name: 'Convert', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Converted text' })
  ).toHaveValue('fp fh f Tamil 2026');
  await page.reload();
  await expect(
    page.getByRole('textbox', { name: 'Text to convert' })
  ).toHaveValue('');
});

test('reopens the complete OCR page offline and reads a new image and PDF', async ({
  browserName,
  page,
  context,
}) => {
  await page.goto('/ocr');
  const asset = await context.request.head(ocrAssets.files.recognition.path);
  const maxAge = Number(
    asset.headers()['cache-control']?.match(/max-age=(\d+)/)?.[1]
  );
  expect(maxAge).toBeGreaterThanOrEqual(30 * 24 * 60 * 60);
  await page.getByRole('button', { name: 'Download OCR files' }).click();
  await expect(
    page.getByText('Ready offline.', { exact: false })
  ).toBeVisible();
  await page.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  await offline.setViewportSize({ width: 360, height: 780 });
  await offline.goto('/ocr');
  await expect(
    offline.getByRole('heading', { name: 'Tamil OCR' })
  ).toBeVisible();
  await expect(
    offline.getByText('Ready offline.', { exact: false })
  ).toBeVisible();
  if (browserName === 'chromium')
    await offline.evaluate(
      (bytes) => {
        const data = new DataTransfer();
        data.items.add(
          new File([Uint8Array.from(bytes)], 'pasted.png', {
            type: 'image/png',
          })
        );
        window.dispatchEvent(
          new ClipboardEvent('paste', { clipboardData: data })
        );
      },
      [...(await readFile(path('mixed.png')))]
    );
  else
    await offline
      .getByLabel('Choose an image or PDF')
      .setInputFiles(path('mixed.png'));
  await expect(
    offline.getByRole('img', { name: 'Selected image preview' })
  ).toBeVisible();
  await offline.getByRole('button', { name: 'Extract text' }).click();
  await expect(
    offline.getByRole('textbox', { name: 'Extracted text' })
  ).toHaveValue(mixed);
  await offline
    .getByLabel('Choose an image or PDF')
    .setInputFiles(path('scanned.pdf'));
  await expect(
    offline.getByRole('img', { name: 'Preview of PDF page 1' })
  ).toBeVisible();
  await offline.getByLabel('PDF page').selectOption('2');
  await expect(
    offline.getByRole('img', { name: 'Preview of PDF page 2' })
  ).toBeVisible();
  await offline.getByRole('button', { name: 'Extract text' }).click();
  await expect(
    offline.getByRole('textbox', { name: 'Extracted text' })
  ).toHaveValue(mixed);
  const allPages = offline.getByRole('button', { name: 'Extract all pages' });
  const [atCancellation] = await Promise.all([
    offline.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          const observer = new MutationObserver(() => {
            const label = document.getElementById('ocr-progress-label');
            if (!label?.textContent?.includes('page 2 of 2')) return;
            const value = document
              .querySelector('main progress')
              ?.getAttribute('value');
            const cancel = Array.from(
              document.querySelectorAll('main button')
            ).find((button) => button.textContent?.trim() === 'Cancel') as
              HTMLButtonElement | undefined;
            observer.disconnect();
            clearTimeout(timeout);
            if (!cancel || value === null || value === undefined) {
              reject(
                new Error('Missing PDF extraction progress or cancel button.')
              );
              return;
            }
            cancel.click();
            resolve(Number(value));
          });
          const timeout = setTimeout(() => {
            observer.disconnect();
            reject(new Error('Did not reach page 2 before cancellation.'));
          }, 15_000);
          observer.observe(document.querySelector('main [role="status"]')!, {
            subtree: true,
            childList: true,
            characterData: true,
          });
        })
    ),
    allPages.click(),
  ]);
  expect(atCancellation).toBeGreaterThanOrEqual(0.5);
  await expect(offline.getByRole('status')).toContainText('OCR cancelled.');
  await expect(
    offline.getByRole('textbox', { name: 'Extracted text' })
  ).toHaveValue(mixed);
  await allPages.click();
  await expect(offline.getByRole('status')).toContainText(
    'Processed 2 PDF pages. Found text on 2.'
  );
  const combined = await offline
    .getByRole('textbox', { name: 'Extracted text' })
    .inputValue();
  const pages = combined.split('\n\n');
  expect(pages).toHaveLength(2);
  expect(pages[0]).toContain('கல்வி');
  expect(pages[1]).toBe(mixed);
  await expect(offline.getByLabel('PDF page')).toHaveValue('2');
  expect(
    await offline.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(360);
  await offline.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect((await offline.getByRole('banner').boundingBox())?.y).toBe(0);
  await offline
    .getByRole('button', { name: 'Remove downloaded models' })
    .click();
  await expect(offline.getByRole('status')).toContainText('removed');
  expect(
    await offline.evaluate((key) => caches.has(key), ocrAssets.cache)
  ).toBe(false);
});

test('cancels a first download, recovers from an invalid cached model and rejects invalid input', async ({
  page,
  context,
}) => {
  await page.goto('/ocr');
  const image = page.getByLabel('Choose an image or PDF');
  await expect(image).toBeEnabled();
  await image.setInputFiles({
    name: 'broken.png',
    mimeType: 'image/png',
    buffer: Buffer.from('broken'),
  });
  const alert = page.getByRole('main').getByRole('alert');
  await expect(alert).toContainText('readable JPEG');
  await context.route('**/recognition.onnx', (route) => route.abort());
  await page.getByRole('button', { name: 'Download OCR files' }).click();
  await expect(alert).toContainText('Could not download recognition.onnx');
  await context.unroute('**/recognition.onnx');
  let releaseDownload: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    releaseDownload = resolve;
  });
  let signalDownload: () => void = () => {};
  const started = new Promise<void>((resolve) => {
    signalDownload = resolve;
  });
  await context.route('**/recognition.onnx', async (route) => {
    signalDownload();
    await held;
    await route.abort().catch(() => {});
  });
  await page.getByRole('button', { name: 'Download OCR files' }).click();
  await started;
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  releaseDownload();
  await expect(page.getByRole('status')).toContainText('OCR cancelled');
  await context.unroute('**/recognition.onnx');
  await page.evaluate(
    async ({ key, url }) => {
      const cache = await caches.open(key);
      await cache.put(url, new Response('corrupt'));
    },
    { key: ocrAssets.cache, url: ocrAssets.files.detection.path }
  );
  const downloaded = context.waitForEvent(
    'response',
    (response) => response.url().endsWith('/detection.onnx') && response.ok()
  );
  await page.evaluate(
    (bytes) => {
      const data = new DataTransfer();
      data.items.add(
        new File([Uint8Array.from(bytes)], 'drop.png', { type: 'image/png' })
      );
      document.querySelector('#ocr-image')!.dispatchEvent(
        new DragEvent('drop', {
          dataTransfer: data,
          bubbles: true,
          cancelable: true,
        })
      );
    },
    [...(await readFile(path('mixed.png')))]
  );
  await page.getByRole('button', { name: 'Extract text' }).click();
  await downloaded;
  await expect(
    page.getByRole('textbox', { name: 'Extracted text' })
  ).toHaveValue(mixed);
});

function distance(expected: string[], actual: string[]) {
  let previous = actual.map((_, index) => index + 1);
  previous.unshift(0);
  for (const [row, source] of expected.entries()) {
    const next = [row + 1];
    for (const [column, target] of actual.entries()) {
      next.push(
        Math.min(
          previous[column + 1] + 1,
          next[column] + 1,
          previous[column] + Number(source !== target)
        )
      );
    }
    previous = next;
  }
  return previous[actual.length];
}

const fixtures: {
  name: string;
  expected: string;
  kind: 'Tamil' | 'Mixed';
  rotation?: 90;
}[] = [
  { name: 'mixed.png', expected: mixed, kind: 'Mixed' },
  {
    name: 'tamil.jpg',
    expected: 'தமிழ் மொழி\nகல்வி அறிவை வளர்க்கும்',
    kind: 'Tamil',
  },
  { name: 'bamini.png', expected: 'வணக்கம் தமிழ்', kind: 'Tamil' },
  {
    name: 'columns.webp',
    expected: 'தமிழ் மொழி\nயாழ்ப்பாணம்\nஇலங்கை\nதிருகோணமலை',
    kind: 'Tamil',
  },
  {
    name: 'symbols.png',
    expected: 'அ ஆ இ க் ங் ஞ் ஷ் ஜ் ஸ் ஹ்\n௧௨௩ 123 தமிழ், மொழி!',
    kind: 'Tamil',
  },
  { name: 'rotation.jpg', expected: mixed, kind: 'Mixed', rotation: 90 },
  {
    name: 'kural-book.jpg',
    expected:
      'அறத்துப்பால்\n1. கடவுள் வாழ்த்து\n2. வான் சிறப்பு\n3. நீத்தார் பெருமை\n4. அறன் வலியுறுத்தல்\n5. இல் வாழ்க்கை\n6. வாழ்க்கைத் துணைநலம்\n7. மக்கட் பேறு',
    kind: 'Tamil',
  },
  {
    name: 'virakesari.jpg',
    expected: 'வீரகேசரி\nVIRAKESARI A NATIONALIST TAMIL DAILY.',
    kind: 'Mixed',
  },
];

test('benchmarks the real model on redistributable Tamil fixtures', async ({
  page,
}, testInfo) => {
  await page.goto('/ocr');
  const files = await Promise.all(
    fixtures.map(
      async ({
        name,
        rotation,
      }): Promise<{ bytes: number[]; rotation: Rotation }> => ({
        bytes: [...(await readFile(path(name)))],
        rotation: rotation ?? 0,
      })
    )
  );
  const samples = await page.evaluate(
    async ({ files, url }) => {
      const worker = new Worker(url, { type: 'module' });
      const call = (request: OcrRequest) =>
        new Promise<OcrResponse>((resolve, reject) => {
          worker.onmessage = ({ data }: MessageEvent<OcrResponse>) => {
            if (data.type === 'error') reject(new Error(data.message));
            else if (data.type !== 'progress') resolve(data);
          };
          worker.onerror = () =>
            reject(new Error('Benchmark OCR worker failed to load.'));
          worker.postMessage(request);
        });
      try {
        const ready = await call({ action: 'initialize', provider: 'wasm' });
        if (ready.type !== 'ready')
          throw new Error('Unexpected benchmark response.');
        const results: OcrResult[] = [];
        for (const { bytes, rotation } of files) {
          const response = await call({
            action: 'recognize',
            image: new Blob([Uint8Array.from(bytes)]),
            rotation,
          });
          if (response.type !== 'result')
            throw new Error('Unexpected benchmark response.');
          results.push(response.result);
        }
        return { initializationMs: ready.initializationMs, results };
      } finally {
        worker.terminate();
      }
    },
    { files, url: ocrAssets.worker }
  );
  const err = (
    expected: string,
    actual: string,
    tokenize: (value: string) => string[]
  ) => {
    const tokens = tokenize(expected.normalize('NFC'));
    return distance(tokens, tokenize(actual.normalize('NFC'))) / tokens.length;
  };
  const results = fixtures.map(({ name, expected, kind }, index) => {
    const { text, durationMs, regions } = samples.results[index];
    return {
      name,
      kind,
      text,
      expected,
      durationMs,
      regions: regions.length,
      cer: err(expected, text, (value) => [...value.replace(/\s+/g, ' ')]),
      wer: err(expected, text, (value) => value.split(/\s+/u)),
      exact: expected.normalize('NFC') === text.normalize('NFC'),
    };
  });
  const summary = (group: typeof results) => {
    const counts = group.reduce(
      (totals, { expected, cer, wer, exact }) => {
        const characters = [...expected.normalize('NFC').replace(/\s+/g, ' ')]
          .length;
        const words = expected.normalize('NFC').split(/\s+/u).length;
        return {
          characters: totals.characters + characters,
          words: totals.words + words,
          charErrors: totals.charErrors + Math.round(cer * characters),
          wordErrors: totals.wordErrors + Math.round(wer * words),
          exact: totals.exact + Number(exact),
        };
      },
      { characters: 0, words: 0, charErrors: 0, wordErrors: 0, exact: 0 }
    );
    return {
      samples: group.length,
      cer: counts.charErrors / counts.characters,
      wer: counts.wordErrors / counts.words,
      exact: counts.exact,
    };
  };
  const report = {
    initializationMs: samples.initializationMs,
    total: summary(results),
    tamil: summary(results.filter(({ kind }) => kind === 'Tamil')),
    mixed: summary(results.filter(({ kind }) => kind === 'Mixed')),
    results,
  };
  process.stdout.write(`${JSON.stringify(report)}\n`);
  await testInfo.attach('ocr-benchmark', {
    contentType: 'application/json',
    body: JSON.stringify(report, null, 2),
  });
  expect(results[0].text).toBe(mixed);
  expect(results.every(({ regions }) => regions > 0)).toBe(true);
  expect(
    results.filter(({ kind }) => kind === 'Tamil').some(({ cer }) => cer < 0.2)
  ).toBe(true);
});
