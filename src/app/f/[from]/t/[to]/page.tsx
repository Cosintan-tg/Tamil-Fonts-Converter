import { notFound } from 'next/navigation';

import { pageMetadata } from '@/app/site-metadata';
import Converter from '@/features/converter/components/converter';
import { conversionHref } from '@/features/converter/lib/font-routes';
import { conversionPairSchema } from '@/features/converter/lib/font-schemas';
import {
  getPriorityConversion,
  priorityConversions,
} from '@/features/converter/lib/priority-conversions';

type Props = PageProps<'/f/[from]/t/[to]'>;

export function generateStaticParams() {
  return priorityConversions.map(({ from, to }) => ({ from, to }));
}

async function getPair(params: Props['params']) {
  const pair = conversionPairSchema.safeParse(await params);
  if (!pair.success) notFound();
  return pair.data;
}

export async function generateMetadata({ params }: Props) {
  const pair = await getPair(params);
  const { from, to } = pair;
  const description =
    getPriorityConversion(pair)?.description ??
    (from === 'Thanglish'
      ? `Type Roman Tamil and copy the result in ${to} encoding. Choose alternative spellings from the Tamil preview.`
      : `Convert Tamil text from ${from} to ${to} in your browser. Paste your text and copy the converted result.`);

  return pageMetadata(
    conversionHref(from, to),
    `${from} to ${to} Converter`,
    description
  );
}

export default async function ConversionPage({ params }: Props) {
  return <Converter initialPair={await getPair(params)} />;
}
