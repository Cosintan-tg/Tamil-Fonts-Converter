export interface ThanglishDecoder {
  /** Unicode Tamil spellings in descending preference order. */
  candidates(word: string): readonly string[];
}

export type ThanglishModel = {
  id: string;
  name: string;
  version: string;
};

export const thanglishModels = [
  { id: 'lekhani', name: 'Lekhani', version: '1.3.0' },
] as const satisfies readonly [ThanglishModel, ...ThanglishModel[]];

export type ThanglishModelId = (typeof thanglishModels)[number]['id'];
