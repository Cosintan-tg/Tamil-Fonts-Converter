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
import { availableFonts } from '@/features/converter/lib/font-families';

type FontName = (typeof availableFonts)[number];

export default function FontCombobox({
  id,
  label,
  value,
  other,
  onChange,
}: {
  id: string;
  label: string;
  value: FontName;
  other: FontName;
  onChange: (font: FontName) => void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const items = availableFonts.filter(
    (font) => font !== other || font === value
  );

  return (
    <Field>
      <FieldLabel className="text-base" htmlFor={id}>
        {label}
      </FieldLabel>
      <Combobox<FontName>
        items={items}
        value={value}
        inputValue={query ?? value}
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
          aria-describedby="font-picker-help"
          placeholder={value}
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
                {font}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
