import type { MetadataRoute } from 'next';

import { siteOrigin } from '@/app/site-metadata';
import { availableFonts } from '@/features/converter/lib/font-families';
import { conversionHref, fontHref } from '@/features/converter/lib/font-routes';
import { priorityConversions } from '@/features/converter/lib/priority-conversions';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    '/',
    '/ocr',
    ...availableFonts.map(fontHref),
    ...priorityConversions.map(({ from, to }) => conversionHref(from, to)),
  ].map((path) => ({ url: new URL(path, siteOrigin).href }));
}
