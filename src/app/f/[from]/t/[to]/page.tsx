import { notFound } from 'next/navigation';

import Converter from '@/features/converter/components/converter';
import { conversionPairSchema } from '@/features/converter/lib/font-schemas';

export default async function ConversionPage({
  params,
}: {
  params: Promise<{ from: string; to: string }>;
}) {
  const pair = conversionPairSchema.safeParse(await params);
  if (!pair.success) notFound();
  return <Converter initialPair={pair.data} />;
}
