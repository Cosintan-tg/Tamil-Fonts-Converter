import { EndType, inflatePathsD, JoinType } from 'clipper2-ts';

import type { Point, Quad } from '@/features/converter/ocr/types';

type Detection = { box: Quad; detectionConfidence: number };
const maxCandidates = 1000;

function bounds(box: Quad) {
  return {
    left: Math.min(...box.map(({ x }) => x)),
    right: Math.max(...box.map(({ x }) => x)),
    top: Math.min(...box.map(({ y }) => y)),
    bottom: Math.max(...box.map(({ y }) => y)),
  };
}

function hull(points: Point[]) {
  const sorted = points.toSorted((a, b) => a.x - b.x || a.y - b.y);
  function half(points: Point[]) {
    const side: Point[] = [];
    for (const p of points) {
      while (side.length > 1) {
        const a = side[side.length - 2];
        const b = side[side.length - 1];
        if ((b.x - a.x) * (p.y - a.y) > (b.y - a.y) * (p.x - a.x)) break;
        side.pop();
      }
      side.push(p);
    }
    return side.slice(0, -1);
  }
  return [...half(sorted), ...half(sorted.reverse())];
}

function minimumBox(points: Point[]) {
  if (points.length < 3) return;
  let best:
    { box: Quad; area: number; width: number; height: number } | undefined;
  for (let index = 0; index < points.length; index++) {
    const a = points[index];
    const b = points[(index + 1) % points.length];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const cos = (b.x - a.x) / length;
    const sin = (b.y - a.y) / length;
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    for (const { x, y } of points) {
      const u = x * cos + y * sin;
      const v = y * cos - x * sin;
      left = Math.min(left, u);
      right = Math.max(right, u);
      top = Math.min(top, v);
      bottom = Math.max(bottom, v);
    }
    const width = right - left;
    const height = bottom - top;
    const area = width * height;
    if (best && area >= best.area) continue;
    const corners = [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ]
      .map(([u, v]) => ({ x: u * cos - v * sin, y: u * sin + v * cos }))
      .sort((a, b) => a.x - b.x || a.y - b.y);
    const [tl, bl] = corners.slice(0, 2).sort((a, b) => a.y - b.y);
    const [tr, br] = corners.slice(2).sort((a, b) => a.y - b.y);
    best = { box: [tl, tr, br, bl], area, width, height };
  }
  return best;
}

function boxScore(map: Float32Array, width: number, height: number, box: Quad) {
  const { left, right, top, bottom } = bounds(box);
  let sum = 0;
  let count = 0;
  for (
    let y = Math.max(0, Math.ceil(top));
    y <= Math.min(height - 1, bottom);
    y++
  ) {
    for (
      let x = Math.max(0, Math.ceil(left));
      x <= Math.min(width - 1, right);
      x++
    ) {
      if (
        box.every((a, index) => {
          const b = box[(index + 1) % box.length];
          return (b.x - a.x) * (y - a.y) >= (b.y - a.y) * (x - a.x) - 1e-6;
        })
      ) {
        sum += map[y * width + x];
        count++;
      }
    }
  }
  return count ? sum / count : 0;
}

// DB contour candidates are the outer boundaries of 8-connected mask components.
// Paddle's OpenCV implementation also enumerates holes and rasterizes scores differently.
export function detectionBoxes(
  map: Float32Array,
  width: number,
  height: number,
  imageWidth: number,
  imageHeight: number
) {
  const mask = Uint8Array.from(map, (value) => Number(value > 0.3));
  const queue = new Int32Array(mask.length);
  const regions: Detection[] = [];
  let candidates = 0;
  for (
    let start = 0;
    start < mask.length && candidates < maxCandidates;
    start++
  ) {
    if (mask[start] !== 1) continue;
    mask[start] = 2;
    queue[0] = start;
    let end = 1;
    const boundary: Point[] = [];
    for (let i = 0; i < end; i++) {
      const x = queue[i] % width;
      const y = Math.floor(queue[i] / width);
      let edge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      for (
        let ny = Math.max(0, y - 1);
        ny <= Math.min(height - 1, y + 1);
        ny++
      ) {
        for (
          let nx = Math.max(0, x - 1);
          nx <= Math.min(width - 1, x + 1);
          nx++
        ) {
          const neighbor = ny * width + nx;
          if (mask[neighbor] === 0) edge = true;
          if (mask[neighbor] !== 1) continue;
          mask[neighbor] = 2;
          queue[end++] = neighbor;
        }
      }
      if (edge) boundary.push({ x, y });
    }
    // Ignore tiny specks before the candidate limit or any geometry work.
    if (end < 9) continue;
    candidates++;
    const initial = minimumBox(hull(boundary));
    if (!initial || Math.min(initial.width, initial.height) < 3) continue;
    const confidence = boxScore(map, width, height, initial.box);
    if (confidence < 0.6) continue;
    const distance =
      (initial.area * 1.5) / (2 * (initial.width + initial.height));
    const expanded = inflatePathsD(
      [initial.box],
      distance,
      JoinType.Round,
      EndType.Polygon
    );
    if (expanded.length !== 1) continue;
    const region = minimumBox(hull(expanded[0]));
    if (!region || Math.min(region.width, region.height) < 5) continue;
    const box = region.box.map(({ x, y }) => ({
      x: Math.min(
        imageWidth - 1,
        Math.max(0, Math.round((x * imageWidth) / width))
      ),
      y: Math.min(
        imageHeight - 1,
        Math.max(0, Math.round((y * imageHeight) / height))
      ),
    })) as Quad;
    regions.push({ box, detectionConfidence: confidence });
  }
  return { regions, truncated: candidates === maxCandidates };
}

export function readingRows<T extends { box: Quad }>(regions: readonly T[]) {
  const items = regions.map((region) => ({ region, ...bounds(region.box) }));
  const heights = items
    .map(({ top, bottom }) => bottom - top)
    .sort((a, b) => a - b);
  const lineHeight = heights[Math.floor(heights.length / 2)] || 1;
  type Item = (typeof items)[number];

  function order(items: Item[]): Item[][] {
    // Split at a shared vertical gutter only when both sides contain overlapping rows.
    const horizontal = items.toSorted((a, b) => a.left - b.left);
    let right = -Infinity;
    for (let index = 0; index < horizontal.length; index++) {
      if (
        index >= 2 &&
        horizontal.length - index >= 2 &&
        horizontal[index].left - right > lineHeight * 1.25
      ) {
        const left = horizontal.slice(0, index);
        const rest = horizontal.slice(index);
        const start = Math.max(
          Math.min(...left.map((item) => item.top)),
          Math.min(...rest.map((item) => item.top))
        );
        const end = Math.min(
          Math.max(...left.map((item) => item.bottom)),
          Math.max(...rest.map((item) => item.bottom))
        );
        if (end - start > lineHeight) return [...order(left), ...order(rest)];
      }
      right = Math.max(right, horizontal[index].right);
    }
    const rows: Item[][] = [];
    const center = ({ top, bottom }: Item) => (top + bottom) / 2;
    for (const item of items.toSorted((a, b) => center(a) - center(b))) {
      const row = rows.at(-1);
      if (row && center(item) - center(row[0]) < lineHeight * 0.5)
        row.push(item);
      else rows.push([item]);
    }
    return rows.map((row) => row.sort((a, b) => a.left - b.left));
  }
  return order(items).map((row) => row.map(({ region }) => region));
}
