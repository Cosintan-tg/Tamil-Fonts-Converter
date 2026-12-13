import { pageMetadata } from '@/app/site-metadata';
import OcrTool from '@/features/converter/ocr/ocr-tool';

export const metadata = pageMetadata(
  '/ocr',
  'Tamil OCR',
  'Extract editable Unicode Tamil and English text from images and scanned PDFs in your browser.'
);

export default function OcrPage() {
  return <OcrTool />;
}
