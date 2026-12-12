import { z } from 'zod';

import { availableFonts } from '@/features/converter/lib/font-families';

export const fontSchema = z.enum(availableFonts);
export const sourceSchema = z.enum([...availableFonts, 'Thanglish']);
export const conversionPairSchema = z.object({
  from: sourceSchema,
  to: fontSchema,
});

export type ConversionPair = z.infer<typeof conversionPairSchema>;
