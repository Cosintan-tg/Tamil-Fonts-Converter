import { expect, test } from 'bun:test';

import { convertText } from '@/features/converter/lib/convert-text';
import { availableFonts } from '@/features/converter/lib/font-families';
import {
  conversionPairSchema,
  fontSchema,
} from '@/features/converter/lib/font-schemas';

test('retains public font route names and validates conversion pairs', () => {
  expect(availableFonts).toHaveLength(22);
  expect(fontSchema.parse('Nakkeeran')).toBe('Nakkeeran');
  expect(
    conversionPairSchema.safeParse({ from: 'Unicode', to: 'Bamini' }).success
  ).toBe(true);
  expect(
    conversionPairSchema.safeParse({ from: 'unknown', to: 'Bamini' }).success
  ).toBe(false);
  expect(
    conversionPairSchema.safeParse({ from: 'Unicode', to: 'Unicode' }).success
  ).toBe(true);
});

test('converts both directions and between legacy encodings', () => {
  expect(convertText('fp fh f', 'Bamini', 'Unicode')).toBe('கி கா க');
  expect(convertText('தமிழ்', 'Unicode', 'Bamini')).toBe('jkpo;');
  expect(convertText('f', 'Bamini', 'Tscii')).toBe('¸');
  expect(convertText('😊', 'Nakkeeran', 'Unicode')).toBe('😊');
});
