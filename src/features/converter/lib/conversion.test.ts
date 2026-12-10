import { expect, test } from 'bun:test';

import { convertText } from '@/features/converter/lib/convert-text';
import { availableFonts } from '@/features/converter/lib/font-families';
import {
  conversionPairSchema,
  fontSchema,
} from '@/features/converter/lib/font-schemas';

test('retains public font route names and validates conversion pairs', () => {
  expect(availableFonts).toHaveLength(24);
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

test('uses the published STMZH mappings for both text representations', () => {
  const privateUse = '\uF03E\uF074\uF0B5 \uF02F \uF0F4ு';
  const ansi = '>tµ / ôு';
  const unicode = 'தமிழ் / ஙு';

  expect(convertText(unicode, 'Unicode', 'Stmzh')).toBe(privateUse);
  expect(convertText(privateUse, 'Stmzh', 'Unicode')).toBe(unicode);
  expect(convertText(privateUse, 'Stmzh', 'StmzhAnsi')).toBe(ansi);
  expect(convertText(ansi, 'StmzhAnsi', 'Stmzh')).toBe(privateUse);
  expect(convertText('ØïeV', 'StmzhAnsi', 'Unicode')).toBe('கெளா');
});

test('converts both directions and between legacy encodings', () => {
  expect(convertText('fp fh f', 'Bamini', 'Unicode')).toBe('கி கா க');
  expect(convertText('தமிழ்', 'Unicode', 'Bamini')).toBe('jkpo;');
  expect(convertText('f', 'Bamini', 'Tscii')).toBe('¸');
  expect(convertText('😊', 'Nakkeeran', 'Unicode')).toBe('😊');
});

test('converts overlapping and decomposed legacy equivalents', () => {
  expect(convertText('û‘', 'Anjal', 'Unicode')).toBe('க்ஷா');
  expect(convertText('nws', 'Bamini', 'Unicode')).toBe('றௌ');
  expect(convertText('nfs; nts;is nfshp', 'Bamini', 'Unicode')).toBe(
    'கெள் வெள்ளை கௌரி'
  );
  expect(convertText('கௌ e\u0301 😀', 'Unicode', 'Bamini')).toBe(
    'nfs e\u0301 😀'
  );
});
