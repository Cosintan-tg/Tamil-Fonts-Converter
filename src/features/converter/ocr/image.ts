import type { OcrPixels, Quad, Rotation } from '@/features/converter/ocr/types';

const maxImageBytes = 20 * 1024 * 1024;
const maxImagePixels = 16_000_000;
const maxImageSide = 8192;
export const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

function sizeFromHeader(header: DataView): [number, number] | undefined {
  if (header.byteLength < 30) return;
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...new Uint8Array(header.buffer, start, length));
  if (header.getUint32(0) === 0x89504e47 && ascii(12, 4) === 'IHDR') {
    return [header.getUint32(16), header.getUint32(20)];
  }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    const chunk = ascii(12, 4);
    if (chunk === 'VP8X') {
      return [
        1 + (header.getUint32(23, true) >>> 8),
        1 + (header.getUint32(26, true) >>> 8),
      ];
    }
    if (chunk === 'VP8L') {
      const size = header.getUint32(21, true);
      return [1 + (size & 0x3fff), 1 + ((size >>> 14) & 0x3fff)];
    }
    if (chunk === 'VP8 ') {
      return [
        header.getUint16(26, true) & 0x3fff,
        header.getUint16(28, true) & 0x3fff,
      ];
    }
  }
  if (header.getUint16(0) !== 0xffd8) return;
  let offset = 2;
  while (offset + 9 < header.byteLength && header.getUint8(offset++) === 0xff) {
    while (offset < header.byteLength && header.getUint8(offset) === 0xff)
      offset++;
    if (offset + 8 >= header.byteLength) return;
    const marker = header.getUint8(offset++);
    if (marker === 0xda || marker === 0xd9) return;
    const length = header.getUint16(offset);
    const frame =
      marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (frame && length >= 8) {
      return [header.getUint16(offset + 5), header.getUint16(offset + 3)];
    }
    if (length < 2) return;
    offset += length;
  }
}

export async function validateImage(image: Blob) {
  if (image.size > maxImageBytes) {
    throw new Error(
      'This image is larger than 20 MiB. Resize it and try again.'
    );
  }
  const header = await image.slice(0, 1024 * 1024).arrayBuffer();
  const size = sizeFromHeader(new DataView(header));
  if (!size || !size.every(Boolean)) {
    throw new Error('Choose a readable JPEG, PNG, or WebP image.');
  }
  const [width, height] = size;
  if (
    Math.max(width, height) > maxImageSide ||
    width * height > maxImagePixels
  ) {
    throw new Error(
      'Use an image under 16 megapixels and at most 8192 pixels on either side.'
    );
  }
  return { width, height };
}

function canvas(width: number, height: number) {
  if (typeof document !== 'undefined') {
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    const context = image.getContext('2d', { willReadFrequently: true });
    if (context) return context;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    const context = new OffscreenCanvas(width, height).getContext('2d', {
      willReadFrequently: true,
    });
    if (context) return context;
  }
  throw new Error('This browser could not create an OCR image canvas.');
}

export async function decodeImage(image: Blob, rotation: Rotation) {
  await validateImage(image);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(image, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(
      'The image could not be decoded. Save it again as JPEG, PNG, or WebP.'
    );
  }
  const sideways = rotation === 90 || rotation === 270;
  const width = sideways ? bitmap.height : bitmap.width;
  const height = sideways ? bitmap.width : bitmap.height;
  try {
    const context = canvas(width, height);
    context.fillStyle = 'white';
    context.fillRect(0, 0, width, height);
    context.translate(width / 2, height / 2);
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    context.resetTransform();
    return context;
  } finally {
    bitmap.close();
  }
}

export function detectionSize(width: number, height: number) {
  const ratio = 960 / Math.max(width, height);
  const rounded = (size: number) =>
    Math.max(128, Math.ceil(Math.floor(size * ratio) / 128) * 128);
  return { width: rounded(width), height: rounded(height) };
}

export function detectionPixels(source: OffscreenCanvas | HTMLCanvasElement) {
  const { width, height } = detectionSize(source.width, source.height);
  const context = canvas(width, height);
  context.drawImage(source, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

export function detectorInput({ width, height, data }: OcrPixels) {
  const stride = width * height;
  const tensor = new Float32Array(3 * stride);
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  for (let channel = 0; channel < 3; channel++) {
    for (let pixel = 0; pixel < stride; pixel++) {
      tensor[channel * stride + pixel] =
        (data[pixel * 4 + 2 - channel] / 255 - mean[channel]) / std[channel];
    }
  }
  return { tensor, width, height };
}

function perspective([a, b, c, d]: Quad) {
  const dx = a.x - b.x + c.x - d.x;
  const dy = a.y - b.y + c.y - d.y;
  const bx = b.x - c.x;
  const by = b.y - c.y;
  const cx = d.x - c.x;
  const cy = d.y - c.y;
  const determinant = bx * cy - by * cx;
  const g = determinant ? (dx * cy - dy * cx) / determinant : 0;
  const h = determinant ? (bx * dy - by * dx) / determinant : 0;
  return (u: number, v: number) => {
    const scale = g * u + h * v + 1;
    return {
      x: ((b.x - a.x + g * b.x) * u + (d.x - a.x + h * d.x) * v + a.x) / scale,
      y: ((b.y - a.y + g * b.y) * u + (d.y - a.y + h * d.y) * v + a.y) / scale,
    };
  };
}

export function recognizerInput(source: OcrPixels, box: Quad) {
  const [a, b, c, d] = box;
  const horizontal = Math.max(
    Math.hypot(a.x - b.x, a.y - b.y),
    Math.hypot(d.x - c.x, d.y - c.y)
  );
  const vertical = Math.max(
    Math.hypot(a.x - d.x, a.y - d.y),
    Math.hypot(b.x - c.x, b.y - c.y)
  );
  const rotate = vertical / horizontal >= 1.5;
  const ratio = rotate ? vertical / horizontal : horizontal / vertical;
  const height = 48;
  const width = Math.min(3200, Math.max(320, Math.floor(height * ratio)));
  const resizedWidth = Math.min(width, Math.ceil(height * ratio));
  const stride = height * width;
  const tensor = new Float32Array(3 * stride);
  const warp = perspective(rotate ? [b, c, d, a] : box);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < resizedWidth; col++) {
      const point = warp((col + 0.5) / resizedWidth, (row + 0.5) / height);
      const x = Math.min(source.width - 1, Math.max(0, point.x));
      const y = Math.min(source.height - 1, Math.max(0, point.y));
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = Math.min(source.width - 1, x0 + 1);
      const y1 = Math.min(source.height - 1, y0 + 1);
      const u = x - x0;
      const v = y - y0;
      for (let channel = 0; channel < 3; channel++) {
        const offset = 2 - channel;
        const top =
          source.data[(y0 * source.width + x0) * 4 + offset] * (1 - u) +
          source.data[(y0 * source.width + x1) * 4 + offset] * u;
        const bottom =
          source.data[(y1 * source.width + x0) * 4 + offset] * (1 - u) +
          source.data[(y1 * source.width + x1) * 4 + offset] * u;
        tensor[channel * stride + row * width + col] =
          (top * (1 - v) + bottom * v) / 127.5 - 1;
      }
    }
  }
  return { tensor, width, height };
}
