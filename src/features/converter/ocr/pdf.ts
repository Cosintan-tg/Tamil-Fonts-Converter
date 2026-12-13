import type { PDFDocumentProxy } from 'pdfjs-dist';

import { pdfAssetBase } from '@/features/converter/ocr/manifest';

const pdfByteLimit = 20 * 1024 * 1024;

export async function openOcrPdf(file: Blob, signal: AbortSignal) {
  if (file.size > pdfByteLimit) {
    throw new Error(
      'This PDF is larger than 20 MiB. Split it into smaller files and try again.'
    );
  }
  const url = new URL(pdfAssetBase + 'pdf.min.mjs', location.origin).href;
  let pdf: typeof import('pdfjs-dist');
  try {
    pdf = await import(
      /* webpackIgnore: true */ /* turbopackIgnore: true */ url
    );
  } catch {
    throw new Error(
      'Could not start the PDF reader. Make the OCR page available offline or reconnect and try again.'
    );
  }
  const data = await file.arrayBuffer();
  signal.throwIfAborted();
  pdf.GlobalWorkerOptions.workerSrc = pdfAssetBase + 'pdf.worker.min.mjs';
  const task = pdf.getDocument({
    data,
    cMapUrl: pdfAssetBase + 'cmaps/',
    standardFontDataUrl: pdfAssetBase + 'standard_fonts/',
    iccUrl: pdfAssetBase + 'iccs/',
    wasmUrl: pdfAssetBase + 'wasm/',
    maxImageSize: 32_000_000,
    canvasMaxAreaInBytes: 64 * 1024 * 1024,
  });
  const abort = () => {
    void task.destroy().catch(() => {});
  };
  signal.addEventListener('abort', abort, { once: true });
  try {
    return await task.promise;
  } catch (error) {
    abort();
    signal.throwIfAborted();
    if ((error as Error).name === 'PasswordException') {
      throw new Error('Open an unlocked copy of this PDF.');
    }
    throw new Error(
      'Could not read this PDF. Save a fresh PDF or export the page as an image.'
    );
  } finally {
    signal.removeEventListener('abort', abort);
  }
}

export async function renderOcrPdfPage(
  document: PDFDocumentProxy,
  number: number,
  signal: AbortSignal
) {
  signal.throwIfAborted();
  const page = await document.getPage(number);
  const canvas = globalThis.document.createElement('canvas');
  try {
    signal.throwIfAborted();
    const size = page.getViewport({ scale: 1 });
    const scale = Math.min(4, 2304 / Math.max(size.width, size.height));
    const viewport = page.getViewport({ scale });
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    const task = page.render({
      canvas,
      viewport,
      annotationMode: 0,
      background: 'white',
    });
    const abort = () => task.cancel();
    signal.addEventListener('abort', abort, { once: true });
    try {
      await task.promise;
      signal.throwIfAborted();
      const image = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((image) =>
          image
            ? resolve(image)
            : reject(new Error('This PDF page could not be rendered.'))
        );
      });
      signal.throwIfAborted();
      return image;
    } finally {
      signal.removeEventListener('abort', abort);
    }
  } finally {
    page.cleanup();
    canvas.width = 1;
    canvas.height = 1;
  }
}
