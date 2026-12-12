import { type NextRequest, NextResponse } from 'next/server';

import { conversionHref } from '@/features/converter/lib/font-routes';
import {
  conversionPairSchema,
  fontSchema,
} from '@/features/converter/lib/font-schemas';

export function proxy({ nextUrl }: NextRequest) {
  // Validate before a loading boundary can start streaming an HTTP 200.
  const notFound = () => NextResponse.rewrite(new URL('/404', nextUrl));
  let segments: string[];
  try {
    segments = nextUrl.pathname.split('/').map(decodeURIComponent);
  } catch {
    return notFound();
  }

  const [, section, first, , second] = segments;
  if (section === 'font') {
    if (!fontSchema.safeParse(first).success) return notFound();
    return;
  }

  const isAlias = section === 't';
  const pair = conversionPairSchema.safeParse(
    isAlias ? { from: second, to: first } : { from: first, to: second }
  );

  if (!pair.success) return notFound();
  if (isAlias) {
    const { from, to } = pair.data;
    return NextResponse.redirect(
      new URL(conversionHref(from, to), nextUrl),
      308
    );
  }
}

export const config = {
  matcher: ['/font/:name', '/f/:from/t/:to', '/t/:to/f/:from'],
};
