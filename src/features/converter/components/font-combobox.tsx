'use client';

import { useState } from 'react';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox';
import { Field, FieldLabel } from '@/components/ui/field';
import type { ConversionPair } from '@/features/converter/lib/font-schemas';

function fontLabel(font: ConversionPair['from']) {
  return font === 'Thanglish' ? 'Thanglish (Roman Tamil)' : font;
}

export default function FontCombobox<FontName extends ConversionPair['from']>({
  id,
  label,
  value,
  other,
  options,
  describedBy = 'font-picker-help',
  onChange,
}: {
  id: string;
  label: string;
  value: FontName;
  other?: ConversionPair['from'];
  options: readonly FontName[];
  describedBy?: string;
  onChange: (font: FontName) => void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const items = options.filter((font) => font !== other || font === value);

  return (
    <Field>
      <FieldLabel className="text-base whitespace-nowrap" htmlFor={id}>
        {label}
      </FieldLabel>
      <Combobox<FontName>
        items={items}
        itemToStringLabel={fontLabel}
        value={value}
        inputValue={query ?? fontLabel(value)}
        onInputValueChange={(input, details) => {
          if (details.reason === 'input-change') setQuery(input);
        }}
        modal={false}
        autoHighlight
        onOpenChange={(open, details) => {
          if (!open) setQuery(null);
          else if (details.reason !== 'input-change') setQuery('');
        }}
        onValueChange={(font) => {
          if (font !== null && font !== value) onChange(font);
        }}
      >
        <ComboboxInput
          id={id}
          aria-describedby={describedBy}
          placeholder={fontLabel(value)}
          className="h-10 bg-background [&_input]:h-full [&_input]:text-base
            [&_input]:font-semibold [&_input]:text-foreground"
          onFocus={(event) => event.currentTarget.select()}
        />
        <ComboboxContent
          className="min-w-44"
          aria-label={`${label} font encodings`}
        >
          <ComboboxEmpty>No matching fonts.</ComboboxEmpty>
          <ComboboxList>
            {(font: FontName) => (
              <ComboboxItem
                key={font}
                value={font}
                className="min-h-10 text-base"
              >
                {fontLabel(font)}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
