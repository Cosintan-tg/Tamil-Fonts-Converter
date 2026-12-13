import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';

import { validateImage } from '@/features/converter/ocr/image';
import { openOcrPdf, renderOcrPdfPage } from '@/features/converter/ocr/pdf';

type Preview = {
  blob: Blob;
  url: string;
  name: string;
  bytes: number;
  dimensions?: { width: number; height: number };
  pdf?: { page: number; pages: number };
};

type Pdf = { document: PDFDocumentProxy; name: string; bytes: number };

function release(document?: PDFDocumentProxy) {
  void document?.loadingTask.destroy().catch(() => {});
}

export function useOcrDocument() {
  const [image, setImage] = useState<Preview | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [documentError, setDocumentError] = useState('');
  const selection = useRef<{ request?: AbortController; pdf?: Pdf }>({});

  function clearDocumentError() {
    setDocumentError('');
  }

  useEffect(() => {
    const source = selection.current;
    return () => {
      source.request?.abort();
      release(source.pdf?.document);
    };
  }, []);

  useEffect(() => {
    const url = image?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [image]);

  function cancelPreparation() {
    selection.current.request?.abort();
    selection.current.request = undefined;
    setPreparing(false);
  }

  async function prepare(work: (signal: AbortSignal) => Promise<void>) {
    cancelPreparation();
    const controller = new AbortController();
    const source = selection.current;
    source.request = controller;
    setPreparing(true);
    setDocumentError('');
    try {
      await work(controller.signal);
      return !controller.signal.aborted;
    } catch (error) {
      if (!controller.signal.aborted) {
        setDocumentError(
          error instanceof Error ? error.message : 'Could not open the file.'
        );
      }
      return false;
    } finally {
      if (source.request === controller) {
        source.request = undefined;
        setPreparing(false);
      }
    }
  }

  function chooseFile(file: File) {
    return prepare(async (signal) => {
      const signature = await file.slice(0, 5).text();
      signal.throwIfAborted();
      const source = selection.current;
      if (
        signature !== '%PDF-' &&
        file.type !== 'application/pdf' &&
        !/\.pdf$/i.test(file.name)
      ) {
        const dimensions = await validateImage(file);
        signal.throwIfAborted();
        release(source.pdf?.document);
        source.pdf = undefined;
        setImage({
          blob: file,
          name: file.name,
          bytes: file.size,
          dimensions,
          url: URL.createObjectURL(file),
        });
        return;
      }
      const document = await openOcrPdf(file, signal);
      try {
        if (document.numPages > 500)
          throw new Error('Split this PDF into files with at most 500 pages.');
        const blob = await renderOcrPdfPage(document, 1, signal);
        signal.throwIfAborted();
        release(source.pdf?.document);
        source.pdf = { document, name: file.name, bytes: file.size };
        setImage({
          blob,
          name: file.name,
          bytes: file.size,
          url: URL.createObjectURL(blob),
          pdf: { page: 1, pages: document.numPages },
        });
      } catch (error) {
        release(document);
        throw error;
      }
    });
  }

  function selectPage(page: number) {
    const pdf = selection.current.pdf;
    if (!pdf || page === image?.pdf?.page) return Promise.resolve(false);
    return prepare(async (signal) => {
      const blob = await renderOcrPdfPage(pdf.document, page, signal);
      signal.throwIfAborted();
      setImage({
        blob,
        name: pdf.name,
        bytes: pdf.bytes,
        url: URL.createObjectURL(blob),
        pdf: { page, pages: pdf.document.numPages },
      });
    });
  }

  function renderPage(page: number, signal: AbortSignal) {
    signal.throwIfAborted();
    const pdf = selection.current.pdf;
    if (!pdf) throw new Error('Choose a PDF before extracting its pages.');
    return image?.pdf?.page === page
      ? Promise.resolve(image.blob)
      : renderOcrPdfPage(pdf.document, page, signal);
  }

  function clearDocument() {
    cancelPreparation();
    release(selection.current.pdf?.document);
    selection.current.pdf = undefined;
    setImage(null);
    setDocumentError('');
  }

  return {
    image,
    preparing,
    documentError,
    clearDocumentError,
    chooseFile,
    selectPage,
    renderPage,
    cancelPreparation,
    clearDocument,
  };
}
