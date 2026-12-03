'use client';

// A low-fidelity sketch of a list of uploads. Each row runs its own instance of the upload machine,
// so the panel shows one machine with three instances, and a preview changes only one row.

import { useMachineReducer } from 'kotick/reducer';
import { Check, X } from 'lucide-react';
import { initialUpload, type UploadState, uploadMachine } from './upload-machine';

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
        <span className={`block h-1.5 w-10 rounded-full ${failed ? 'bg-destructive/60' : 'bg-foreground/10'}`} />
      </span>
      <span className="ml-auto flex items-center justify-end gap-2">
        <Status state={state} />
      </span>
    </li>
  );
}

function Status({ state }: { state: UploadState }) {
  switch (state.status) {
    case 'uploading':
      return (
        <span className="block h-1.5 w-14 overflow-hidden rounded-full bg-foreground/10">
          <span className="block h-full rounded-full bg-foreground/40" style={{ width: `${state.progress * 100}%` }} />
        </span>
      );
    case 'done':
      return (
        <span className="grid size-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <Check className="size-3" strokeWidth={3} />
        </span>
      );
    case 'failed':
      return (
        <>
          <span className="flex h-5 items-center rounded-md border border-foreground/25 px-1.5">
            <span className="block h-1 w-5 rounded-full bg-foreground/25" />
          </span>
          <span className="grid size-5 place-items-center rounded-full bg-destructive/15 text-destructive">
            <X className="size-3" strokeWidth={3} />
          </span>
        </>
      );
  }
}
