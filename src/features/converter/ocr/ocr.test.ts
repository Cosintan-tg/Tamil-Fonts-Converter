import { expect, test } from 'bun:test';

import { matchesOcrAsset } from '@/features/converter/ocr/assets';
import { detectionBoxes, readingRows } from '@/features/converter/ocr/geometry';
import {
  detectionSize,
  recognizerInput,
  validateImage,
} from '@/features/converter/ocr/image';
import { ocrAssets } from '@/features/converter/ocr/manifest';
import {
  decodeCtc,
  loadDictionary,
} from '@/features/converter/ocr/recognition';
import type { Quad } from '@/features/converter/ocr/types';

function rectangle(
  left: number,
  top: number,
  right: number,
  bottom: number
): Quad {
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];
}

test('the shipped names, byte counts, dictionary class order and digests match the manifest', async () => {
  for (const asset of [
    ocrAssets.files.dictionary,
    ocrAssets.files.detection,
    ocrAssets.files.recognition,
  ]) {
    const data = await Bun.file(`public${asset.path}`).arrayBuffer();
    expect(await matchesOcrAsset(data, asset)).toBe(true);
    const corrupted = new Uint8Array(data.slice(0));
    corrupted[0] ^= 1;
    expect(await matchesOcrAsset(corrupted.buffer, asset)).toBe(false);
  }
  const dictionary = loadDictionary(
    await Bun.file(`public${ocrAssets.files.dictionary.path}`).arrayBuffer()
  );
  expect(dictionary).toHaveLength(515);
  expect(dictionary[0]).toBe('');
  expect(dictionary.at(-1)).toBe(' ');
  expect(dictionary).toContain('௲');
  expect(dictionary).toContain('ழ');
  expect(dictionary).toContain('்');
});

test('CTC collapses repeats, preserves separated repeats and normalizes Tamil to NFC', () => {
  const dictionary = ['', 'கெ', 'ா', 'T', ' '];
  const winners = [1, 1, 2, 4, 3, 3, 0, 3];
  const data = Float32Array.from(
    winners.flatMap((winner) =>
      dictionary.map((_, index) => (index === winner ? 0.9 : 0.05))
    )
  );
  const result = decodeCtc(
    data,
    [1, winners.length, dictionary.length],
    dictionary
  );
  expect(result.text).toBe('கொ TT');
  expect(result.confidence).toBeCloseTo(0.9);
  expect(() => decodeCtc(data, [1, winners.length, 10], dictionary)).toThrow(
    'dictionary'
  );
});

test('recognition produces padded BGR CHW floats and detector uses the configured strides', () => {
  expect(detectionSize(1000, 500)).toEqual({ width: 1024, height: 512 });
  const source = {
    width: 2,
    height: 2,
    colorSpace: 'srgb',
    data: new Uint8ClampedArray(Array(4).fill([255, 127, 0, 255]).flat()),
  } as ImageData;
  const { width, height, tensor } = recognizerInput(
    source,
    rectangle(0, 0, 1, 1)
  );
  expect([width, height]).toEqual([320, 48]);
  expect(tensor[0]).toBe(-1);
  expect(tensor[width * height]).toBeCloseTo(127 / 127.5 - 1);
  expect(tensor[2 * width * height]).toBe(1);
  expect(tensor[48]).toBe(0);
});

test('DB postprocessing expands solid detections, rejects noise and clamps coordinates', () => {
  const map = new Float32Array(40 * 30);
  for (let y = 1; y < 9; y++) {
    map.fill(0.95, y * 40 + 2, y * 40 + 20);
  }
  map[28 * 40 + 32] = 0.99;
  const { regions } = detectionBoxes(map, 40, 30, 80, 60);
  expect(regions).toHaveLength(1);
  expect(regions[0].box[0]).toEqual({ x: 0, y: 0 });
  expect(regions[0].box[2].x).toBeGreaterThan(38);
});

test('reading order follows both columns before proceeding and aligns fragments within a row', () => {
  const items = [
    { id: 'right bottom', box: rectangle(70, 25, 98, 35) },
    { id: 'left bottom', box: rectangle(5, 25, 35, 35) },
    { id: 'right top', box: rectangle(70, 6, 98, 16) },
    { id: 'left top', box: rectangle(5, 5, 35, 15) },
  ];
  expect(readingRows(items).map((row) => row.map(({ id }) => id))).toEqual([
    ['left top'],
    ['left bottom'],
    ['right top'],
    ['right bottom'],
  ]);
  expect(
    readingRows(items.slice(2)).map((row) => row.map(({ id }) => id))
  ).toEqual([['left top', 'right top']]);
});

test('malformed and oversized image headers are rejected before decoding', async () => {
  await expect(validateImage(new Blob(['not an image']))).rejects.toThrow(
    'readable'
  );
  const header = new DataView(new ArrayBuffer(33));
  header.setUint32(0, 0x89504e47);
  header.setUint32(12, 0x49484452);
  header.setUint32(16, 5000);
  header.setUint32(20, 5000);
  await expect(validateImage(new Blob([header.buffer]))).rejects.toThrow(
    '16 megapixels'
  );
});
