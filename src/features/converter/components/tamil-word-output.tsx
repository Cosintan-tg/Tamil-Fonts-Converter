import { InfoIcon } from 'lucide-react';
import { Fragment, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { FieldTitle } from '@/components/ui/field';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { fontFamilyMap } from '@/features/converter/lib/font-families';
import type { TamilSegment } from '@/features/converter/lib/thanglish';

export function TamilOutputLabel({
  id,
  children,
}: {
  id: string;
  children: string;
}) {
  const triggerId = useId();
  const helpId = `${id}-spelling-help`;
  const [visibility, setVisibility] = useState<
    'closed' | 'transient' | 'activated'
  >('closed');

  return (
    <div className="flex min-h-6 items-center gap-1">
      <FieldTitle id={id} className="text-base leading-snug">
        {children}
      </FieldTitle>
      <TooltipProvider>
        <Tooltip
          open={visibility !== 'closed'}
          onOpenChange={(next, { reason }) => {
            setVisibility((current) => {
              // A touch tap can dispatch a mouse leave after opening the help.
              if (current === 'activated' && reason === 'trigger-hover')
                return current;
              return next ? 'transient' : 'closed';
            });
          }}
          triggerId={triggerId}
        >
          <TooltipTrigger
            id={triggerId}
            closeOnClick={false}
            onClick={() =>
              setVisibility((current) =>
                current === 'activated' ? 'closed' : 'activated'
              )
            }
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Spelling help"
                aria-describedby={helpId}
              />
            }
          >
            <InfoIcon aria-hidden data-icon />
          </TooltipTrigger>
          <TooltipContent
            id={helpId}
            role="tooltip"
            keepMounted
            className="max-w-(--available-width)"
          >
            Choose an underlined word to see other spellings.
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

function TamilWord({
  text,
  choices,
  onSelect,
}: {
  text: string;
  choices: string[];
  onSelect: (text: string) => void;
}) {
  const [selectionCount, setSelectionCount] = useState(0);

  return (
    <Popover>
      <PopoverTrigger
        lang="ta"
        className="cursor-pointer rounded-sm text-left underline
          decoration-muted-foreground/70 decoration-dotted underline-offset-4
          hover:decoration-ring focus-visible:outline-2
          focus-visible:outline-ring"
      >
        <span
          key={selectionCount}
          data-selected={selectionCount > 0}
          className="data-[selected=true]:animate-word-highlight"
        >
          {text}
        </span>
      </PopoverTrigger>
      <PopoverContent
        className="max-h-(--available-height) max-w-(--available-width)
          overflow-auto"
      >
        <PopoverTitle>Choose a spelling</PopoverTitle>
        <div
          className="grid gap-1"
          lang="ta"
          style={{ fontFamily: fontFamilyMap.Unicode }}
        >
          {choices.map((choice) => (
            <PopoverClose
              key={choice}
              render={
                <Button
                  type="button"
                  variant={choice === text ? 'secondary' : 'ghost'}
                  className="h-auto min-h-10 justify-start text-base
                    wrap-anywhere whitespace-normal"
                  aria-pressed={choice === text}
                />
              }
              onClick={() => {
                onSelect(choice);
                if (choice !== text) setSelectionCount((count) => count + 1);
              }}
            >
              {choice}
            </PopoverClose>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function TamilWordOutput({
  labelId,
  segments,
  onSelect,
}: {
  labelId: string;
  segments: TamilSegment[];
  onSelect: (offset: number, text: string) => void;
}) {
  return (
    <ScrollArea
      className="h-(--editor-pane-height) min-h-28 w-full resize-y
        overflow-hidden rounded-lg border border-input bg-accent/40
        focus-within:border-ring"
      viewportProps={{
        role: 'region',
        'aria-labelledby': labelId,
        tabIndex: 0,
        className:
          'px-2.5 py-2 text-base leading-relaxed wrap-anywhere whitespace-pre-wrap',
      }}
      style={{ fontFamily: fontFamilyMap.Unicode }}
    >
      {segments.length === 0 && (
        <span className="text-muted-foreground">
          Converted text appears here.
        </span>
      )}
      {segments.map(({ offset, text, choices, occurrence }) =>
        choices && choices.length > 1 ? (
          <TamilWord
            key={`word-${occurrence ?? offset}`}
            text={text}
            choices={choices}
            onSelect={(choice) => onSelect(offset, choice)}
          />
        ) : (
          <Fragment key={offset}>{text}</Fragment>
        )
      )}
    </ScrollArea>
  );
}
