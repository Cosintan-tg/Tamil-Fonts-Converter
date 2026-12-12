import type { ThanglishDecoder } from '@/features/converter/lib/thanglish-models';

export type TamilSegment = {
  offset: number;
  text: string;
  choices?: string[];
  occurrence?: number;
  chosen?: boolean;
};

export function romanWords(input: string) {
  return input.matchAll(/[A-Za-z]+/g);
}

export function transliterate(text: string, decoder: ThanglishDecoder) {
  const segments: TamilSegment[] = [];
  const words = new Map<string, string[]>();
  let offset = 0;
  for (const { 0: word, index } of romanWords(text)) {
    if (index > offset) {
      segments.push({ offset, text: text.slice(offset, index) });
    }
    let choices = words.get(word);
    if (!choices) {
      choices = [...new Set(decoder.candidates(word))].filter((candidate) =>
        /[\u0b80-\u0bff]/u.test(candidate)
      );
      words.set(word, choices);
    }
    segments.push({
      offset: index,
      text: choices[0] ?? word,
      choices,
    });
    offset = index + word.length;
  }
  if (offset < text.length) segments.push({ offset, text: text.slice(offset) });
  return segments;
}
