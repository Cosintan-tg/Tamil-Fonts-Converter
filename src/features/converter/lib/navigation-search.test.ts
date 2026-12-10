import { expect, test } from 'bun:test';
import { regExpList } from 'tamil-language-tools-and-assets';

import { availableFonts } from '@/features/converter/lib/font-families';
import { searchPages } from '@/features/converter/lib/navigation-search';

test('the lightweight font catalog includes every legacy encoding', () => {
  const catalog = availableFonts.map((name) =>
    name === 'Nakkeeran' ? 'Nakkeeeran' : name
  );
  expect(new Set<string>(catalog)).toEqual(
    new Set([
      ...Object.keys(regExpList).filter((name) => !name.startsWith('Uni')),
      'Unicode',
    ])
  );
});

test('search finds encoding pages and keeps the requested conversion direction', () => {
  expect(searchPages('  bAM  ')[0]?.href).toBe('/font/Bamini');
  expect(searchPages('bamini → unicode').map(({ href }) => href)).toEqual([
    '/f/Bamini/t/Unicode',
  ]);
  expect(searchPages('unic to bam').map(({ href }) => href)).toEqual([
    '/f/Unicode/t/Bamini',
  ]);
  expect(searchPages('xyzzy')).toEqual([]);
});
