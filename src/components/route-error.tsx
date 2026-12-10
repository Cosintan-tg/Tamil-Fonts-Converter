import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';

export default function RouteError({
  errorHeading,
  errorDescription,
  children,
}: {
  errorHeading: string;
  errorDescription: string;
  children: React.ReactNode;
}) {
  return (
    <main
      className="mx-auto grid min-h-96 w-full max-w-lg content-center px-4 py-12
        sm:px-6"
    >
      <Empty className="border border-border bg-card">
        <EmptyHeader>
          <EmptyTitle>
            <h1 className="text-xl">{errorHeading}</h1>
          </EmptyTitle>
          <EmptyDescription>{errorDescription}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{children}</EmptyContent>
      </Empty>
    </main>
  );
}
