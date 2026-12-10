import { regExpList } from 'tamil-language-tools-and-assets';

type Rule = [source: string, target: string];

function compileRules(font: string, reverse: boolean) {
  const key = font === 'Nakkeeran' ? 'Nakkeeeran' : font;
  const mapping = Object.hasOwn(regExpList, key) ? regExpList[key] : undefined;
  if (!mapping) throw new Error(`Unknown font: ${font}`);

  // Keep the app's literal, longest-match behavior in both directions.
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

function applyRules(text: string, font: string, reverse: boolean) {
  const rules = compileRules(font, reverse);
  let output = '';
  let index = 0;
  while (index < text.length) {
    const match = rules
      .get(text[index])
      ?.find(([source]) => text.startsWith(source, index));
    if (match) {
      output += match[1];
      index += match[0].length;
    } else {
      output += text[index];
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
