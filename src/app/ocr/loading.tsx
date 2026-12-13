import { Skeleton } from '@/components/ui/skeleton';

export default function OcrLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6
        sm:py-6"
    >
      <span role="status" className="sr-only">
        Loading Tamil OCR…
      </span>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-8 w-36 sm:h-9" />
          <Skeleton className="size-11" />
        </div>
        <Skeleton className="min-h-12 w-fit max-w-full sm:min-h-6">
          <span className="invisible">
            Extract editable Tamil and English from images and scanned PDFs.
          </span>
        </Skeleton>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-[calc(var(--ocr-work-area)+15.5rem)]" />
        <Skeleton className="h-[calc(var(--ocr-work-area)+15.5rem)]" />
      </div>
      <Skeleton className="h-5 w-80 max-w-full" />
    </main>
  );
}
