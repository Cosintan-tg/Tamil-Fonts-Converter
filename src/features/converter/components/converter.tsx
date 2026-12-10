'use client';

import { usePathname } from 'next/navigation';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import EncodingBreadcrumb from '@/features/converter/components/encoding-breadcrumb';
import FontCombobox from '@/features/converter/components/font-combobox';
import { convertText } from '@/features/converter/lib/convert-text';
import { fontFamilyMap } from '@/features/converter/lib/font-families';
import { conversionHref } from '@/features/converter/lib/font-routes';
import {
  type ConversionPair,
  conversionPairSchema,
} from '@/features/converter/lib/font-schemas';

function fontStyle(font: keyof typeof fontFamilyMap) {
  return {
    fontFamily: fontFamilyMap[font],
  };
}

function readPair(pathname: string) {
  const [, direction, first, , second] = pathname.split('/');
  const result = conversionPairSchema.safeParse(
    direction === 'f'
      ? { from: first, to: second }
      : { from: second, to: first }
  );
  return result.data;
}

export default function Converter({
  initialPair,
}: {
  initialPair: ConversionPair;
}) {
  const pathname = usePathname();
  const { from, to } = readPair(pathname) ?? initialPair;
  const [text, setText] = useState('');
  const [submittedText, setSubmittedText] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>(
    'idle'
  );
  const output = useMemo(
    () => convertText(submittedText, from, to),
    [submittedText, from, to]
  );

  function selectPair(
    nextFrom: keyof typeof fontFamilyMap,
    nextTo: keyof typeof fontFamilyMap
  ) {
    setCopyStatus('idle');
    setSubmittedText(text);
    // Keep the current editor mounted while Next synchronizes the shareable URL.
    window.history.pushState(null, '', conversionHref(nextFrom, nextTo));
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(output);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  }

  return (
    <main
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:px-6 sm:py-6"
    >
      <header className="space-y-1.5">
        <EncodingBreadcrumb current="Converter" />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {from} to {to}
        </h1>
        <p className="text-base text-muted-foreground">
          Choose two fonts and paste your text.
        </p>
      </header>
      <Card size="sm">
        <CardContent>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              setCopyStatus('idle');
              setSubmittedText(text);
            }}
          >
            <FieldGroup className="grid w-full max-w-sm grid-cols-2 gap-3">
              <FieldDescription id="font-picker-help" className="sr-only">
                Type part of a font name, then choose from the list.
              </FieldDescription>
              <FontCombobox
                id="fontFrom"
                label="From"
                value={from}
                other={to}
                onChange={(font) => selectPair(font, to)}
              />
              <FontCombobox
                id="fontTo"
                label="To"
                value={to}
                other={from}
                onChange={(font) => selectPair(from, font)}
              />
            </FieldGroup>
            <FieldGroup className="grid gap-3 md:grid-cols-2">
              <Field>
                <FieldLabel className="text-base" htmlFor="textInput">
                  Text to convert
                </FieldLabel>
                <Textarea
                  id="textInput"
                  className="field-sizing-fixed h-(--editor-pane-height)
                    min-h-28 resize-y bg-background text-base leading-relaxed"
                  spellCheck={false}
                  style={fontStyle(from)}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="இங்கே உரையை உள்ளிடவும்..."
                />
              </Field>
              <Field>
                <FieldLabel className="text-base" htmlFor="textOutput">
                  Converted text
                </FieldLabel>
                <Textarea
                  id="textOutput"
                  className="field-sizing-fixed h-(--editor-pane-height)
                    min-h-28 resize-y bg-accent/40 text-base leading-relaxed"
                  style={fontStyle(to)}
                  value={output}
                  placeholder="மாற்றப்பட்ட உரை இங்கே தோன்றும்..."
                  readOnly
                />
              </Field>
            </FieldGroup>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button type="submit" className="min-h-11 px-2 text-base">
                Convert
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 px-2 text-base"
                onClick={() => selectPair(to, from)}
                disabled={from === to}
              >
                Swap fonts
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 px-2 text-base"
                onClick={() => {
                  setText('');
                  setSubmittedText('');
                  setCopyStatus('idle');
                }}
              >
                Clear
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 px-2 text-base"
                onClick={copyOutput}
                disabled={!output}
              >
                Copy
              </Button>
            </div>
            <FieldDescription
              role="status"
              data-state={copyStatus}
              className="min-h-6 text-base data-[state=failed]:text-destructive"
            >
              {copyStatus === 'copied' && 'Copied to clipboard.'}
              {copyStatus === 'failed' &&
                'Copy failed. Select the result to copy it.'}
            </FieldDescription>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
