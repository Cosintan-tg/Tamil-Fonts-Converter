import { notFound } from 'next/navigation';

import { pageMetadata } from '@/app/site-metadata';
import ConversionDirectory from '@/features/converter/components/conversion-directory';
import { fontHref } from '@/features/converter/lib/font-routes';
import { fontSchema } from '@/features/converter/lib/font-schemas';

type Props = PageProps<'/font/[name]'>;

async function getFont(params: Props['params']) {
  const font = fontSchema.safeParse((await params).name);
  if (!font.success) notFound();
  return font.data;
}

export async function generateMetadata({ params }: Props) {
  const font = await getFont(params);
  const description =
    font === 'Unicode'
      ? 'Find Unicode Tamil converters for Bamini and other legacy encodings, or use Thanglish to type Tamil in Roman letters.'
      : `Find converters from ${font} to Unicode Tamil and other encodings, or choose a converter that outputs ${font} text.`;

  return pageMetadata(fontHref(font), `${font} Font Converters`, description);
}

export default async function FontDetailPage({ params }: Props) {
  return <ConversionDirectory fontName={await getFont(params)} />;
}
