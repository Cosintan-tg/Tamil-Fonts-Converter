import type { availableFonts } from '@/features/converter/lib/font-families';
import type { ConversionPair } from '@/features/converter/lib/font-schemas';

type FontName = (typeof availableFonts)[number];

export function fontHref(font: FontName) {
  return `/font/${font}` as const;
}

export function conversionHref(from: ConversionPair['from'], to: FontName) {
  return `/f/${from}/t/${to}` as const;
}
