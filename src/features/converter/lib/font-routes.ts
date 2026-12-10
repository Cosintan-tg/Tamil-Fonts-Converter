import type { availableFonts } from '@/features/converter/lib/font-families';

type FontName = (typeof availableFonts)[number];

export function fontHref(font: FontName) {
  return `/font/${font}` as const;
}

export function conversionHref(from: FontName, to: FontName) {
  return `/f/${from}/t/${to}` as const;
}
