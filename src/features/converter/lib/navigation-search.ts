import { availableFonts } from '@/features/converter/lib/font-families';
import { conversionHref, fontHref } from '@/features/converter/lib/font-routes';

const directoryPages = [
  { href: '/', label: 'All encodings', kind: 'Directory' },
  { href: '/ocr', label: 'Tamil OCR', kind: 'Tool' },
  ...availableFonts.map((font) => ({
    href: fontHref(font),
    label: font,
    kind: 'Encoding',
  })),
];

const conversionPages = availableFonts.flatMap((from) =>
  availableFonts
    .filter((to) => to !== from)
    .map((to) => ({
      href: conversionHref(from, to),
      label: `${from} to ${to}`,
      kind: 'Converter',
    }))
);

const pages = [...directoryPages, ...conversionPages];

export function searchPages(query: string) {
  const terms = (query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (term) => term !== 'to'
  );
  if (terms.length === 0) return directoryPages.slice(0, 8);

  return pages
    .filter(({ label }) => {
      const words = label.toLowerCase().split(' ');
      let start = 0;
      return terms.every((term) => {
        const index = words.findIndex(
          (word, index) => index >= start && word.startsWith(term)
        );
        if (index < 0) return false;
        start = index + 1;
        return true;
      });
    })
    .slice(0, 12);
}
