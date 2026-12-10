import { notFound } from 'next/navigation';

import ConversionDirectory from '@/features/converter/components/conversion-directory';
import { fontSchema } from '@/features/converter/lib/font-schemas';

export default async function FontDetailPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const font = fontSchema.safeParse((await params).name);
  if (!font.success) notFound();
  return <ConversionDirectory fontName={font.data} />;
}
