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
      <Skeleton className="h-8 w-36" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </main>
  );
}
