'use client';

import '@/app/globals.css';

import RouteError from '@/components/route-error';
import { Button } from '@/components/ui/button';

export default function PageError({ reset }: { reset: () => void }) {
  const content = (
    <RouteError
      errorHeading="Something went wrong"
      errorDescription="Reload this view to try again."
    >
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </RouteError>
  );
  return (
    <html lang="en">
      <body>{content}</body>
    </html>
  );
}
