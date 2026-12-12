import type { ThanglishDecoder } from '@/features/converter/lib/thanglish-models';
import { Transliterator } from '@/features/converter/lib/vendor/translit.js';

async function fetchAsset(name: string) {
  const response = await fetch(`/lekhani/tamil/${name}`);
  if (!response.ok) throw new Error(`Could not load Lekhani asset: ${name}`);
  return response;
}

export async function loadLekhani(
  readAsset = fetchAsset
): Promise<ThanglishDecoder> {
  const [model, json, words, rerank] = await Promise.all([
    readAsset('model.q4.gz').then((response) => response.arrayBuffer()),
    readAsset('model.json.gz').then((response) => response.arrayBuffer()),
    readAsset('words.bin.gz').then((response) => response.arrayBuffer()),
    readAsset('rerank.json').then((response) => response.json()),
  ]);
  const runner = await Transliterator.load({ model, json, words, rerank });
  return {
    candidates: (word) => runner.word(word).candidates.map(({ text }) => text),
  };
}
