import { applyMapping, regExpList } from 'tamil-language-tools-and-assets';

type Rule = [source: string, target: string];

const tamilCharacter = /[\u0b80-\u0bff]/u;

function compileRules(font: string, reverse: boolean) {
  const key = font === 'Nakkeeran' ? 'Nakkeeeran' : font;
  const mapping = Object.hasOwn(regExpList, key) ? regExpList[key] : undefined;
  if (!mapping) throw new Error(`Unknown font: ${font}`);

  // Prefer longer literal matches when candidates have equal coverage.
  const rules = new Map<string, Rule[]>();
  for (const [pattern, unicode] of mapping) {
    if (!(pattern instanceof RegExp)) continue;
    const legacy = pattern.source.replace(
      /\\(?:u([\da-f]{4})|x([\da-f]{2})|(.))/gi,
      (_, unicode, hex, escaped) =>
        unicode || hex
          ? String.fromCharCode(Number.parseInt(unicode ?? hex, 16))
          : escaped
    );
    const [source, target] = reverse ? [unicode, legacy] : [legacy, unicode];
    if (!source) continue;
    const group = rules.get(source[0]) ?? [];
    group.push([source, target]);
    rules.set(source[0], group);
  }
  for (const group of rules.values()) {
    group.sort(([a], [b]) => b.length - a.length);
  }
  return rules;
}

function applyRules(
  text: string,
  font: string,
  reverse: boolean,
  unencoded?: Set<string>
) {
  if (font === 'Bamini' || font === 'Stmzh' || font === 'StmzhAnsi') {
    const mapping = regExpList[reverse ? `Uni${font}` : font];
    const output = applyMapping(text, mapping);
    if (unencoded) {
      // Some STMZH glyphs deliberately retain a Unicode vowel sign.
      let remaining = output;
      for (const [, target] of mapping) {
        if (tamilCharacter.test(target)) {
          remaining = remaining.replaceAll(target, '');
        }
      }
      for (const character of remaining) {
        if (tamilCharacter.test(character)) unencoded.add(character);
      }
    }
    return output;
  }

  const rules = compileRules(font, reverse);
  const input = reverse
    ? text.replace(/[\u0b80-\u0bff]+/g, (tamil) => tamil.normalize('NFC'))
    : text;
  const unmapped = reverse ? undefined : new Uint32Array(input.length + 1);
  if (unmapped) {
    for (let index = input.length - 1; index >= 0; index--) {
      let best = Infinity;
      for (const [source] of rules.get(input[index]) ?? []) {
        if (input.startsWith(source, index)) {
          best = Math.min(best, unmapped[index + source.length]);
        }
        if (best === 0) break;
      }
      unmapped[index] = best === Infinity ? 1 + unmapped[index + 1] : best;
    }
  }

  let output = '';
  let index = 0;
  while (index < input.length) {
    const match = rules
      .get(input[index])
      ?.find(
        ([source]) =>
          input.startsWith(source, index) &&
          (!unmapped || unmapped[index + source.length] === unmapped[index])
      );
    if (match) {
      output += match[1];
      index += match[0].length;
    } else {
      if (unencoded && tamilCharacter.test(input[index])) {
        unencoded.add(input[index]);
      }
      output += input[index];
      index++;
    }
  }
  return output;
}

export function convertText(text: string, from: string, to: string) {
  if (from === to) return text;
  const unicode = from === 'Unicode' ? text : applyRules(text, from, false);
  return to === 'Unicode' ? unicode : applyRules(unicode, to, true);
}

export function encodeTamil(text: string, to: string) {
  const unencoded = new Set<string>();
  const output =
    to === 'Unicode' ? text : applyRules(text, to, true, unencoded);
  return { output, unencoded: [...unencoded] };
}
