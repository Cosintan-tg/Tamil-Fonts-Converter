import type { ConversionPair } from '@/features/converter/lib/font-schemas';

export const priorityConversions = [
  {
    from: 'Bamini',
    to: 'Unicode',
    description:
      'Paste text from a Bamini document to turn it into Unicode Tamil you can search, copy, and share.',
  },
  {
    from: 'Unicode',
    to: 'Bamini',
    description:
      'Convert Unicode Tamil for a legacy document or layout that requires Bamini. Apply the Bamini font in the destination app.',
  },
  {
    from: 'Thanglish',
    to: 'Unicode',
    description:
      'Type Tamil in Roman letters to get Tamil script. Select a converted word to see alternative spellings.',
  },
] satisfies (ConversionPair & { description: string })[];

export function getPriorityConversion({ from, to }: ConversionPair) {
  return priorityConversions.find(
    (pair) => pair.from === from && pair.to === to
  );
}
