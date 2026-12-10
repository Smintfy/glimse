import type { ReactNode } from 'react';
import { Crossfade } from '@/components/docs/crossfade';

/** Splits a caption on its backticks. The parts at odd indexes were in backticks, so they are code. */
export function splitCode(caption: string): ReadonlyArray<string> {
  return caption.split('`');
}

function Caption({ text }: { text: string }): ReactNode {
  return splitCode(text).map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

/**
 * The caption of the current beat of a figure that plays by itself, with a crossfade to the next caption.
 * A list of all captions is for a screen reader.
 */
export function BeatCaption({ captions, beat }: { captions: ReadonlyArray<string>; beat: number }) {
  return (
    <>
      {/* The height of the longest caption: three lines in a narrow column, two lines in the full column. */}
      {/* Two beats with one caption do not crossfade. */}
      {/* A code chip has no vertical padding here, because the lines are close and two chips would overlap. */}
      {/* An item of the crossfade is a flex column, so the paragraph keeps the text and the code chips on the same lines. */}
      <Crossfade
        aria-hidden
        blur
        value={captions[beat]}
        keyOf={(caption) => caption ?? ''}
        className="mt-3 min-h-12 text-xs text-muted-foreground sm:min-h-8 [&_code]:py-0"
      >
        {(caption) => <p className="m-0">{caption !== undefined && <Caption text={caption} />}</p>}
      </Crossfade>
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
