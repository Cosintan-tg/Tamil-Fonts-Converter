export class Transliterator {
  static load(assets: {
    model: ArrayBuffer;
    json: ArrayBuffer;
    words: ArrayBuffer;
    rerank: object;
  }): Promise<Transliterator>;

  word(input: string): { candidates: { text: string }[] };
}
