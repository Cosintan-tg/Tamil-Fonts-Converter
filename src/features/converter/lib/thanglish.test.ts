import { createHash } from 'node:crypto';

import { beforeAll, expect, test } from 'bun:test';

import {
  convertText,
  encodeTamil,
} from '@/features/converter/lib/convert-text';
import { availableFonts } from '@/features/converter/lib/font-families';
import { conversionPairSchema } from '@/features/converter/lib/font-schemas';
import { loadLekhani } from '@/features/converter/lib/lekhani-decoder';
import {
  type TamilSegment,
  transliterate,
} from '@/features/converter/lib/thanglish';
import type { ThanglishDecoder } from '@/features/converter/lib/thanglish-models';
import { trackWords } from '@/features/converter/lib/thanglish-occurrences';

const assets = new URL('../../../../public/lekhani/tamil/', import.meta.url);
let model: ThanglishDecoder;

beforeAll(async () => {
  model = await loadLekhani(
    async (name) => new Response(Bun.file(new URL(name, assets)))
  );
});

test('matches the pinned upstream Lekhani checksums', async () => {
  const checksums = {
    'model.q4.gz':
      '0f715e173370265b357c11bbf3890a00431e957077dddbc14d267ef58ab1a35b',
    'model.json.gz':
      '5450baa92595c99c7ef9c78327b43e68db77b832a7a21cebc3da150cf1c1299a',
    'words.bin.gz':
      '29f766cf2199eda8677b9c976d4740f536f8112e26bf98738ce52302dca04797',
    'rerank.json':
      '5831c3eafeefecb7b150f0c1b0ec7ec9e2da92f22c436a1cbd17ff42b55e8e1c',
  };
  for (const [name, checksum] of Object.entries(checksums)) {
    const bytes = await Bun.file(new URL(name, assets)).bytes();
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(checksum);
  }
  const runner = Bun.file(new URL('./vendor/translit.js', import.meta.url));
  expect(
    createHash('sha256')
      .update(await runner.bytes())
      .digest('hex')
  ).toBe('a13917d45b9f6884cdc3e137d173e67511874e301638bf49403fa2aaa308b1c3');
});

function unicode(segments: TamilSegment[]) {
  return segments.map(({ text }) => text).join('');
}

test('uses the top Tamil candidates and preserves separators and existing Tamil', () => {
  expect(unicode(transliterate('enna seikiraai', model))).toBe('என்ன செய்கிறாய்');
  const mixed = 'enna,  seikiraai?\r\n\tதமிழ் enna! 😀\n';
  expect(unicode(transliterate(mixed, model))).toBe(
    'என்ன,  செய்கிறாய்?\r\n\tதமிழ் என்ன! 😀\n'
  );
});

test('provides ranked choices per occurrence and round-trips a selected spelling via Bamini', () => {
  const segments = transliterate('enna enna seikiraai', model);
  const second = segments.find((part) => part.offset === 5)!;
  expect(second.choices).toEqual([...model.candidates('enna')]);
  second.text = second.choices![1];
  const chosen = unicode(segments);
  expect(chosen).toBe('என்ன என்னா செய்கிறாய்');
  const bamini = encodeTamil(chosen, 'Bamini');
  expect(bamini.unencoded).toEqual([]);
  expect(convertText(bamini.output, 'Bamini', 'Unicode')).toBe(chosen);
});

test('accepts Thanglish only as a source and uses every existing target encoder', () => {
  const tamil = unicode(transliterate('enna seikiraai', model));
  for (const to of availableFonts) {
    expect(conversionPairSchema.parse({ from: 'Thanglish', to }).to).toBe(to);
    expect(encodeTamil(tamil, to).output).toBe(
      convertText(tamil, 'Unicode', to)
    );
  }
  expect(
    conversionPairSchema.safeParse({ from: 'Bamini', to: 'Thanglish' }).success
  ).toBe(false);
});

test('reports unmapped Tamil while preserving the exact legacy encoder output', () => {
  expect(encodeTamil('கி ௐ', 'Bamini')).toEqual({
    output: 'fp ௐ',
    unencoded: ['ௐ'],
  });
  expect(encodeTamil('ஙு ௐ', 'Stmzh')).toEqual({
    output: '\uF0F4ு ௐ',
    unencoded: ['ௐ'],
  });
});

test('keeps duplicate occurrences distinct when inserting and deleting the same word', () => {
  const initial = trackWords(
    { input: '', words: [], nextOccurrence: 0 },
    'enna enna',
    9
  );
  const inserted = trackWords(initial, 'enna enna enna', 5);
  expect(inserted.words.map(({ occurrence }) => occurrence)).toEqual([2, 0, 1]);
  const deleted = trackWords(inserted, 'enna enna', 0);
  expect(deleted.words.map(({ occurrence }) => occurrence)).toEqual([0, 1]);
});

test('retains unchanged words inside a pasted replacement and drops changed words', () => {
  const initial = trackWords(
    { input: '', words: [], nextOccurrence: 0 },
    'enna, tamil enna! seikiraai',
    27
  );
  const pasted = 'vanakkam tamil enna seithai';
  const updated = trackWords(initial, pasted, pasted.length);
  expect(
    updated.words.map(({ word, occurrence }) => [word, occurrence])
  ).toEqual([
    ['vanakkam', 4],
    ['tamil', 1],
    ['enna', 2],
    ['seithai', 5],
  ]);
});
