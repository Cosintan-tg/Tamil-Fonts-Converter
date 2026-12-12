import { diffArrays } from 'diff';

import { romanWords } from '@/features/converter/lib/thanglish';

export type ThanglishDraft = {
  input: string;
  words: { offset: number; word: string; occurrence: number }[];
  nextOccurrence: number;
};

export function trackWords(
  previous: ThanglishDraft,
  input: string,
  caret: number
): ThanglishDraft {
  if (previous.input === input) return previous;

  const before = previous.input;
  let prefix = 0;
  let suffix = 0;
  // Anchor the unchanged spans around the caret so an inserted duplicate does
  // not take the identity of a word that was already beside it.
  while (
    suffix < before.length &&
    suffix < input.length - caret &&
    before[before.length - 1 - suffix] === input[input.length - 1 - suffix]
  ) {
    suffix++;
  }
  while (
    prefix < caret &&
    prefix < before.length - suffix &&
    before[prefix] === input[prefix]
  ) {
    prefix++;
  }

  const oldByOffset = new Map(
    previous.words.map((word) => [word.offset, word])
  );
  const matched = new Set<number>();
  const delta = input.length - before.length;
  const words = Array.from(romanWords(input), ({ 0: word, index: offset }) => {
    const oldOffset =
      offset + word.length <= prefix
        ? offset
        : offset >= input.length - suffix
          ? offset - delta
          : -1;
    const old = oldByOffset.get(oldOffset);
    const occurrence = old?.word === word ? old.occurrence : undefined;
    if (occurrence !== undefined) matched.add(occurrence);
    return { offset, word, occurrence };
  });

  // A replacement can change several spans at once. Align the words between
  // the anchored spans, skipping words that cannot match.
  const oldUnmatched = previous.words.filter(
    ({ occurrence }) => !matched.has(occurrence)
  );
  const newUnmatched = words.filter(
    ({ occurrence }) => occurrence === undefined
  );
  const oldVocabulary = new Set(oldUnmatched.map(({ word }) => word));
  const newVocabulary = new Set(newUnmatched.map(({ word }) => word));
  const oldMiddle = oldUnmatched.filter(({ word }) => newVocabulary.has(word));
  const newMiddle = newUnmatched.filter(({ word }) => oldVocabulary.has(word));
  if (oldMiddle.length && newMiddle.length) {
    const changes = diffArrays(oldMiddle, newMiddle, {
      comparator: (left, right) => left.word === right.word,
    });
    let oldIndex = 0;
    let newIndex = 0;
    for (const { added, removed, value } of changes) {
      if (!added && !removed) {
        for (let index = 0; index < value.length; index++) {
          newMiddle[newIndex + index].occurrence =
            oldMiddle[oldIndex + index].occurrence;
        }
      }
      if (!added) oldIndex += value.length;
      if (!removed) newIndex += value.length;
    }
  }

  let nextOccurrence = previous.nextOccurrence;
  return {
    input,
    words: words.map((word) => ({
      ...word,
      occurrence: word.occurrence ?? nextOccurrence++,
    })),
    nextOccurrence,
  };
}
