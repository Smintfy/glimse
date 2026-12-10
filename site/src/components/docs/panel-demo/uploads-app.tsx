'use client';

// A low-fidelity sketch of a list of uploads. Each row runs its own instance of the upload machine,
// so the panel shows one machine with three instances, and a preview changes only one row.

import { useMachineReducer } from 'glimse/reducer';
import { Crossfade } from '@/components/docs/crossfade';
import { CheckIcon, XIcon } from '@/components/icons';
import { initialUpload, uploadMachine } from './upload-machine';
import type { UploadState } from './upload-machine';

/** The width of the name bar of each row, so the rows do not look the same. */
const nameWidths = ['w-24', 'w-16', 'w-20'] as const;

export function UploadsApp() {
  return (
    <div className="flex h-full flex-col items-center px-6 pt-16">
      <div className="grid w-64 gap-3 rounded-xl bg-background p-4 shadow-edge">
        <div className="flex items-center justify-between">
          <span className="block h-2.5 w-20 rounded-full bg-foreground/25" />
          <span className="flex h-6 items-center rounded-md border border-foreground/25 px-2">
            <span className="block h-1.5 w-8 rounded-full bg-foreground/25" />
          </span>
        </div>
        <ul className="m-0 grid list-none p-0">
          {nameWidths.map((width) => (
            <Upload key={width} width={width} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function Upload({ width }: { width: (typeof nameWidths)[number] }) {
  const [state] = useMachineReducer(uploadMachine, initialUpload);
  const failed = state.status === 'failed';

  return (
    <li
      data-demo="upload"
      data-state={state.status}
      className="flex h-11 items-center gap-2.5 border-t border-foreground/10 first:border-t-0"
    >
      <span className="size-7 shrink-0 rounded-md bg-foreground/10" />
      <span className="grid gap-1.5">
        <span className={`block h-2 rounded-full bg-foreground/10 ${width}`} />
        <span
          className={`block h-1.5 w-10 rounded-full transition-[background-color] duration-200 ease-out-strong ${failed ? 'bg-destructive/60' : 'bg-foreground/10'}`}
        />
      </span>
      {/* The span fills its item and centers the status, so a short status does not go to the top of the cell during a crossfade. */}
      <Crossfade value={state} keyOf={(shown) => (shown.status === 'uploading' ? 'uploading' : 'finished')} className="ml-auto">
        {(shown) => (
          <span className="flex flex-1 items-center justify-end gap-2">
            <Status state={shown} />
          </span>
        )}
      </Crossfade>
    </li>
  );
}

function Status({ state }: { state: UploadState }) {
  switch (state.status) {
    case 'uploading':
      return (
        <span className="block h-1.5 w-14 overflow-hidden rounded-full bg-foreground/10">
          {/* The fill is as wide as the track and moves along it, so only a transform changes and its round end keeps its shape. */}
          <span
            className="block h-full rounded-full bg-foreground/40 transition-[translate] duration-200 ease-out-strong"
            style={{ translate: `${(state.progress - 1) * 100}%` }}
          />
        </span>
      );
    case 'done':
    case 'failed':
      // Done and failed share the badge. The badge stays, only its icon changes, and the retry button comes and goes beside it.
      return (
        <>
          <Crossfade value={state.status === 'failed'} keyOf={String}>
            {(failed) =>
              failed && (
                <span className="flex h-5 items-center rounded-md border border-foreground/25 px-1.5">
                  <span className="block h-1 w-5 rounded-full bg-foreground/25" />
                </span>
              )
            }
          </Crossfade>
          <span className="grid size-5 place-items-center rounded-full bg-foreground/10 text-foreground/50">
            <Crossfade blur value={state.status === 'failed'} keyOf={String} className="place-items-center">
              {(failed) => (failed ? <XIcon className="size-3" strokeWidth={3} /> : <CheckIcon className="size-3" strokeWidth={3} />)}
            </Crossfade>
          </span>
        </>
      );
  }
}
