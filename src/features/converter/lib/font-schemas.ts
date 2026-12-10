import { z } from 'zod';

import { availableFonts } from '@/features/converter/lib/font-families';

export const fontSchema = z.enum(availableFonts);
export const conversionPairSchema = z.object({
  from: fontSchema,
  to: fontSchema,
});

export type ConversionPair = z.infer<typeof conversionPairSchema>;
