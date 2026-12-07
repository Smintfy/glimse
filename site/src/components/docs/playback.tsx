'use client';

import { useEffect, useState } from 'react';
import { createClock } from '@/components/docs/panel-demo/clock';
import { IconSwap } from '@/components/icon-swap';
import { PauseIcon, PlayIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';

/** The clock of a demo that plays by itself, and the pause state that the reader sets with the play button. */
export function usePlayback() {
  const [clock] = useState(createClock);
  const [paused, setPaused] = useState(false);

  useEffect(() => clock.setPaused(paused), [clock, paused]);

  return { clock, paused, toggle: () => setPaused((value) => !value) };
}

/**
 * The play and pause button at the top right of a demo, in the style of the copy button of a code block.
 * The card of the demo must have `relative`.
 */
export function PlaybackButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <div className="absolute top-2 right-2 z-10 flex rounded-[min(var(--radius-md),12px)] bg-card">
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground"
        aria-label={paused ? 'Play demo' : 'Pause demo'}
        data-demo-playback={paused ? 'paused' : 'playing'}
        onClick={onToggle}
      >
        <IconSwap swapped={paused} from={<PauseIcon variant="fill" className="size-4" />} to={<PlayIcon variant="fill" className="size-4" />} />
      </Button>
    </div>
  );
}
