'use client';

import { RotateCw, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import {
  ocrConversionPath,
  offerOcrText,
} from '@/features/converter/lib/ocr-handoff';
import { OcrClient } from '@/features/converter/ocr/client';
import { imageTypes } from '@/features/converter/ocr/image';
import { ocrDownloadBytes } from '@/features/converter/ocr/manifest';
import { hasOcrShell, prepareOcrShell } from '@/features/converter/ocr/offline';
import type { OcrProgress, Rotation } from '@/features/converter/ocr/types';
import { useOcrDocument } from '@/features/converter/ocr/use-ocr-document';

const downloadSize = (ocrDownloadBytes / 1024 ** 2).toFixed(1);

function progressLabel(progress: OcrProgress | null) {
  switch (progress?.stage) {
    case 'download':
      return 'Downloading and checking OCR files…';
    case 'initialize':
      return 'Starting the OCR models…';
    case 'decode':
      return 'Opening the image…';
    case 'detect':
      return 'Finding text regions…';
    case 'recognize':
      return `Reading region ${progress.completed + 1} of ${progress.total}…`;
    default:
      return 'Preparing OCR…';
  }
}

function saveText(text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/plain;charset=utf-8' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tamil-ocr.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function OcrTool() {
  const router = useRouter();
  const [client] = useState(() => new OcrClient());
  const {
    image,
    preparing,
    documentError,
    clearDocumentError,
    chooseFile,
    selectPage,
    renderPage,
    cancelPreparation,
    clearDocument,
  } = useOcrDocument();
  const [rotation, setRotation] = useState<Rotation>(0);
  const [text, setText] = useState('');
  const [limitNotice, setLimitNotice] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [task, setTask] = useState<
    'download' | 'ocr' | 'pdf' | 'remove' | null
  >(null);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [pdfProgress, setPdfProgress] = useState<{
    page: number;
    total: number;
  } | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [availability, setAvailability] = useState({
    models: false,
    shell: false,
  });
  const [dragging, setDragging] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const operation = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const shellPreparation = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([OcrClient.hasModels(), hasOcrShell()])
      .then(([models, shell]) => {
        if (!controller.signal.aborted && !operation.current)
          setAvailability({ models, shell });
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setInteractive(true);
      });
    return () => {
      controller.abort();
      operation.current?.abort();
      operation.current = null;
      client.dispose();
    };
  }, [client]);

  function resetResult() {
    setRotation(0);
    setText('');
    setLimitNotice('');
    setNotice('');
  }

  async function chooseInput(file: File) {
    if (operation.current) return;
    setError('');
    if (await chooseFile(file)) resetResult();
  }

  const pasteImage = useEffectEvent((event: ClipboardEvent) => {
    if (operation.current) return;
    const clipboard = event.clipboardData;
    const file =
      Array.from(clipboard?.files ?? []).find(({ type }) =>
        type.startsWith('image/')
      ) ??
      Array.from(clipboard?.items ?? [])
        .find(({ kind, type }) => kind === 'file' && type.startsWith('image/'))
        ?.getAsFile();
    if (!file) return;
    event.preventDefault();
    void chooseInput(file);
  });

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => pasteImage(event);
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  async function extractPdf(
    pdf: { page: number; pages: number },
    signal: AbortSignal,
    report: (update: OcrProgress) => void
  ) {
    const pages: string[] = [];
    let truncated = 0;
    for (let page = 1; page <= pdf.pages; page++) {
      signal.throwIfAborted();
      setPdfProgress({ page, total: pdf.pages });
      setProgress(null);
      try {
        const blob = await renderPage(page, signal);
        signal.throwIfAborted();
        const result = await client.recognize(
          blob,
          page === pdf.page ? rotation : 0,
          report
        );
        signal.throwIfAborted();
        if (result.text) pages.push(result.text);
        if (result.truncated) truncated++;
      } catch (error) {
        signal.throwIfAborted();
        const message =
          error instanceof Error ? error.message : 'Text extraction failed.';
        throw new Error(
          `Could not extract page ${page} of ${pdf.pages}. ${message}`,
          { cause: error }
        );
      }
    }
    setText(pages.join('\n\n'));
    setLimitNotice(
      truncated
        ? `Reached the text region limit on ${truncated} ${truncated === 1 ? 'page' : 'pages'}. Review those pages against the original PDF.`
        : ''
    );
    setNotice(
      pages.length
        ? `Processed ${pdf.pages} PDF ${pdf.pages === 1 ? 'page' : 'pages'}. Found text on ${pages.length}. Review the result before using it.`
        : `No text found across ${pdf.pages} PDF ${pdf.pages === 1 ? 'page' : 'pages'}.`
    );
  }

  async function start(action: 'download' | 'ocr' | 'pdf' | 'remove') {
    if (
      operation.current ||
      preparing ||
      (action === 'ocr' && !image) ||
      (action === 'pdf' && !image?.pdf)
    )
      return;
    const controller = new AbortController();
    operation.current = controller;
    setTask(action);
    setError('');
    clearDocumentError();
    setNotice('');
    setProgress(null);
    try {
      if (action === 'remove') {
        await client.removeModels();
        if (controller.signal.aborted) return;
        setAvailability((current) => ({ ...current, models: false }));
        setNotice('Downloaded OCR models and runtime removed.');
        return;
      }
      if (!availability.models)
        void navigator.storage?.persist?.().catch(() => false);
      if (!shellPreparation.current) {
        shellPreparation.current = prepareOcrShell().then((saved) => {
          if (!saved) shellPreparation.current = null;
          return saved;
        });
      }
      const report = (update: OcrProgress) => {
        if (!controller.signal.aborted) setProgress(update);
      };
      await client.initialize(report);
      const models = await OcrClient.hasModels().catch(() => false);
      if (controller.signal.aborted) return;
      setAvailability((current) => ({ ...current, models }));

      if (action === 'pdf' && image?.pdf) {
        await extractPdf(image.pdf, controller.signal, report);
      } else if (action === 'ocr' && image) {
        const result = await client.recognize(image.blob, rotation, report);
        if (controller.signal.aborted) return;
        setLimitNotice(
          result.truncated
            ? 'Reached the text region limit. Split the image into smaller sections and try again.'
            : ''
        );
        setText(result.text);
        setNotice(
          result.text
            ? `Read ${result.regions.length} text ${result.regions.length === 1 ? 'region' : 'regions'}. Review the result before using it.`
            : 'No text found. Try rotating the image or using a clearer scan.'
        );
      } else {
        setNotice(
          models
            ? 'OCR models downloaded.'
            : 'OCR is ready for this visit. The browser could not save the models.'
        );
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(
          error instanceof Error
            ? error.message
            : 'OCR could not complete this request.'
        );
      }
    } finally {
      if (operation.current === controller) {
        operation.current = null;
        setTask(null);
        setProgress(null);
        setPdfProgress(null);
        setCancelling(false);
        if (controller.signal.aborted) {
          setNotice('OCR cancelled.');
          void OcrClient.hasModels()
            .then((models) => {
              if (!operation.current)
                setAvailability((current) => ({ ...current, models }));
            })
            .catch(() => {});
        } else {
          void shellPreparation.current?.then((shell) => {
            if (!controller.signal.aborted)
              setAvailability((current) => ({ ...current, shell }));
          });
        }
      }
    }
  }

  function cancel() {
    if (preparing) {
      cancelPreparation();
      setNotice('File preparation cancelled.');
      return;
    }
    if (!operation.current || operation.current.signal.aborted) return;
    operation.current.abort();
    setCancelling(true);
    client.cancel();
  }

  const busy = task !== null || preparing;
  const pageFraction =
    progress?.stage === 'recognize' ? progress.completed / progress.total : 0;
  const progressValue = pdfProgress
    ? (pdfProgress.page - 1 + pageFraction) / pdfProgress.total
    : progress?.stage === 'download'
      ? progress.loaded / progress.total
      : progress?.stage === 'recognize'
        ? progress.completed / progress.total
        : undefined;

  return (
    <main
      className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6
        sm:py-6"
    >
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Tamil OCR
        </h1>
        <p className="text-muted-foreground">
          Extract editable Tamil and English from images and scanned PDFs. Your
          file stays in this browser.
        </p>
      </header>
      <FieldGroup className="grid items-start gap-4 md:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle>Source</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div
              data-dragging={dragging}
              className="rounded-lg border border-dashed border-input
                bg-background p-3 data-[dragging=true]:border-ring
                data-[dragging=true]:bg-accent"
              onDragOver={(event) => {
                event.preventDefault();
                if (!busy) setDragging(true);
              }}
              onDragLeave={(event) => {
                if (
                  !(event.relatedTarget instanceof Node) ||
                  !event.currentTarget.contains(event.relatedTarget)
                )
                  setDragging(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                const file = event.dataTransfer.files[0];
                if (file) void chooseInput(file);
              }}
            >
              <Field>
                <FieldLabel htmlFor="ocr-image">
                  <Upload aria-hidden="true" className="size-4" /> Choose an
                  image or PDF
                </FieldLabel>
                <Input
                  ref={fileInput}
                  id="ocr-image"
                  type="file"
                  className="h-10"
                  aria-describedby="ocr-image-help"
                  accept={[...imageTypes, 'application/pdf', '.pdf'].join(',')}
                  disabled={!interactive || busy}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) void chooseInput(file);
                    event.currentTarget.value = '';
                  }}
                />
                <FieldDescription id="ocr-image-help">
                  Drop a JPEG, PNG, WebP, or PDF up to 20 MiB. You can also
                  paste an image. Images can be up to 16 megapixels.
                </FieldDescription>
              </Field>
            </div>
            {image && (
              <figure className="m-0 flex flex-col gap-2">
                <div
                  className="grid aspect-video max-h-72 place-items-center
                    overflow-hidden rounded-md border bg-muted"
                >
                  {/* A user-owned blob URL never passes through the Next image optimizer. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={
                      image.pdf
                        ? `Preview of PDF page ${image.pdf.page}`
                        : 'Selected image preview'
                    }
                    src={image.url}
                    data-rotation={rotation}
                    className="h-full min-h-0 w-full min-w-0 object-contain
                      data-[rotation=180]:rotate-180
                      data-[rotation=270]:scale-50
                      data-[rotation=270]:-rotate-90 data-[rotation=90]:scale-50
                      data-[rotation=90]:rotate-90"
                  />
                </div>
                <figcaption
                  className="flex min-w-0 flex-wrap items-center justify-between
                    gap-2 text-sm text-muted-foreground"
                >
                  <span className="min-w-0 flex-1 truncate" title={image.name}>
                    {image.name}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      setRotation(((rotation + 90) % 360) as Rotation);
                      setNotice('');
                    }}
                  >
                    <RotateCw data-icon="inline-start" aria-hidden="true" />{' '}
                    Rotate 90°
                  </Button>
                </figcaption>
              </figure>
            )}
            {image?.pdf && (
              <Field orientation="horizontal">
                <FieldLabel htmlFor="ocr-pdf-page">PDF page</FieldLabel>
                <NativeSelect
                  id="ocr-pdf-page"
                  value={image.pdf.page}
                  disabled={busy}
                  onChange={async (event) => {
                    const page = Number(event.currentTarget.value);
                    setError('');
                    if (await selectPage(page)) resetResult();
                  }}
                >
                  {Array.from({ length: image.pdf.pages }, (_, index) => (
                    <NativeSelectOption key={index + 1} value={index + 1}>
                      {index + 1} of {image.pdf?.pages}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="min-h-11"
                disabled={!image || busy}
                onClick={() => void start('ocr')}
              >
                Extract text
              </Button>
              {image?.pdf && (
                <Button
                  type="button"
                  className="min-h-11"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void start('pdf')}
                >
                  Extract all pages
                </Button>
              )}
              {busy && task !== 'remove' && (
                <Button
                  type="button"
                  className="min-h-11"
                  variant="outline"
                  disabled={cancelling}
                  onClick={cancel}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="button"
                className="min-h-11"
                variant="ghost"
                disabled={busy || (!image && !text && !error && !documentError)}
                onClick={() => {
                  clearDocument();
                  resetResult();
                  setError('');
                  setNotice('Cleared.');
                  fileInput.current?.focus();
                }}
              >
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle>Result</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Field>
              <FieldLabel htmlFor="ocr-text">Extracted text</FieldLabel>
              <Textarea
                id="ocr-text"
                value={text}
                onChange={(event) => setText(event.currentTarget.value)}
                className="field-sizing-fixed min-h-56 resize-y bg-background
                  text-base leading-relaxed"
                spellCheck={false}
                readOnly={busy}
                placeholder="Extracted text appears here."
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="min-h-11"
                variant="outline"
                disabled={!text || busy}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text);
                    setNotice('Copied to clipboard.');
                  } catch {
                    setNotice(
                      'Could not copy automatically. Select and copy the text.'
                    );
                  }
                }}
              >
                Copy
              </Button>
              <Button
                type="button"
                className="min-h-11"
                variant="outline"
                disabled={!text || busy}
                onClick={() => saveText(text)}
              >
                Download text
              </Button>
              <Button
                type="button"
                className="min-h-11"
                variant="outline"
                disabled={!text || busy}
                onClick={() => {
                  if (!navigator.onLine) {
                    setNotice(
                      'Reconnect to open the converter. Copy and download are available offline.'
                    );
                    return;
                  }
                  offerOcrText(text);
                  router.push(ocrConversionPath);
                }}
              >
                Send to converter
              </Button>
            </div>
            {limitNotice && (
              <Alert>
                <AlertDescription>{limitNotice}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </FieldGroup>
      <div
        role="status"
        className="flex flex-col gap-1 text-sm text-muted-foreground"
      >
        {busy && task !== 'remove' && (
          <>
            <span id="ocr-progress-label">
              {cancelling
                ? 'Cancelling OCR…'
                : preparing
                  ? 'Preparing preview…'
                  : pdfProgress
                    ? `${progress ? 'Reading' : 'Rendering'} page ${pdfProgress.page} of ${pdfProgress.total}…`
                    : progressLabel(progress)}
            </span>
            <progress
              aria-labelledby="ocr-progress-label"
              className="h-2 w-full accent-primary"
              max={1}
              value={progressValue}
            />
          </>
        )}
        {!busy && notice}
      </div>
      {(documentError || error) && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{documentError || error}</AlertDescription>
        </Alert>
      )}
      <section
        aria-labelledby="ocr-offline-heading"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg
          border bg-card p-3"
      >
        <div className="flex flex-col gap-1">
          <h2 id="ocr-offline-heading" className="text-sm font-semibold">
            Offline OCR files
          </h2>
          <p className="text-sm text-muted-foreground">
            {availability.models && availability.shell
              ? 'Ready offline. You can reopen this page without a connection.'
              : availability.models
                ? 'Models saved. Keep this page open while offline.'
                : `The first setup downloads ${downloadSize} MiB of OCR files, plus the offline PDF reader and page.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(!availability.models || !availability.shell) && (
            <Button
              type="button"
              variant="outline"
              disabled={!interactive || busy}
              onClick={() => void start('download')}
            >
              {availability.models ? 'Save page offline' : 'Download OCR files'}
            </Button>
          )}
          {availability.models && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => void start('remove')}
            >
              Remove downloaded models
            </Button>
          )}
        </div>
      </section>
    </main>
  );
}
