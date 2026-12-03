import type { ReactNode } from 'react';

/** Splits a caption on its backticks. The parts at odd indexes were in backticks, so they are code. */
export function splitCode(caption: string): readonly string[] {
  return caption.split('`');
}

function Caption({ text }: { text: string }): ReactNode {
  return splitCode(text).map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

/** The caption of the current beat of a figure that plays by itself, the beat dots, and a list of all captions for a screen reader. */
export function BeatCaption({ captions, beat }: { captions: readonly string[]; beat: number }) {
  return (
    <>
      <div className="mt-3 flex items-start gap-3">
        {/* The height of the longest caption: three lines in a narrow column, two lines in the full column. */}
        {/* A new caption is a new element, so it fades in from its starting style. */}
        {/* Two beats with one caption do not fade. */}
        {/* A code chip has no vertical padding here, because the lines are close and two chips would overlap. */}
        <p
          key={captions[beat]}
          aria-hidden
          className="m-0 min-h-12 flex-1 text-xs text-muted-foreground transition-opacity duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0 sm:min-h-8 [&_code]:py-0"
        >
          {captions[beat] !== undefined && <Caption text={captions[beat]} />}
        </p>
        <div aria-hidden className="flex shrink-0 gap-1 pt-1.5">
          {captions.map((_caption, index) => (
            // The beats of a figure never change order, and two beats can have one caption.
            <span
              key={index}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${index === beat ? 'w-4 bg-foreground' : 'w-1.5 bg-muted-foreground/30'}`}
            />
          ))}
        </div>
      </div>
      <ol className="sr-only">
        {captions.map((caption, index) => (
          // Two beats can have one caption, so the caption is not a unique key.
          <li key={index}>
            <Caption text={caption} />
          </li>
        ))}
      </ol>
    </>
  );
}
