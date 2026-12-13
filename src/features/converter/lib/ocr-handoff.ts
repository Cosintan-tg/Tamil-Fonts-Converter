import { conversionHref } from '@/features/converter/lib/font-routes';

export const ocrConversionPath = conversionHref('Unicode', 'Bamini');

let pending: { text: string; expires: number } | undefined;
let cleanup: ReturnType<typeof setTimeout> | undefined;

export function offerOcrText(text: string) {
  clearOcrText();
  pending = { text, expires: Date.now() + 60_000 };
  cleanup = setTimeout(clearOcrText, 60_000);
}

export function readOcrText(pathname: string) {
  return pathname === ocrConversionPath &&
    pending &&
    pending.expires > Date.now()
    ? pending.text
    : '';
}

export function clearOcrText() {
  pending = undefined;
  clearTimeout(cleanup);
}
