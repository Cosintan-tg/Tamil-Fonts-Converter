export function loadDictionary(data: ArrayBuffer) {
  const dictionary: unknown = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(data)
  );
  if (
    !Array.isArray(dictionary) ||
    dictionary.length === 0 ||
    !dictionary.every(
      (value): value is string => typeof value === 'string' && value.length > 0
    )
  ) {
    throw new Error('The OCR character dictionary is invalid.');
  }
  return ['', ...dictionary, ' '];
}

export function decodeCtc(
  data: Float32Array,
  dimensions: readonly number[],
  dictionary: readonly string[]
) {
  const [batch, steps, classes] = dimensions;
  if (
    batch !== 1 ||
    classes !== dictionary.length ||
    data.length !== steps * classes
  ) {
    throw new Error(
      'The OCR model output does not match its character dictionary.'
    );
  }
  let previous = 0;
  let total = 0;
  let characters = 0;
  let text = '';
  for (let step = 0; step < steps; step++) {
    const offset = step * classes;
    let best = 0;
    for (let index = 1; index < classes; index++) {
      if (data[offset + index] > data[offset + best]) best = index;
    }
    if (best > 0 && best !== previous) {
      text += dictionary[best];
      total += data[offset + best];
      characters++;
    }
    previous = best;
  }
  return {
    text: text.normalize('NFC').trim(),
    confidence: characters ? total / characters : 0,
  };
}
