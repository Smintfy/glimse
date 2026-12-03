'use client';

import { cn } from 'cn';
import { useState } from 'react';

/** One row of a state tree. `id` is the dot path below the root: the leaf id for a leaf, and empty for the root. */
export type TreeRow = {
  id: string;
  name: string;
  path: readonly string[];
  /** For each level of the path, whether the node at that level is the last child of its parent. */
  last: readonly boolean[];
  leaf: boolean;
};

const line = 'absolute left-[7px] w-px transition-colors duration-150 ease-out';
const tone = (onPath: boolean) => (onPath ? 'bg-muted-foreground' : 'bg-input');

/**
 * A state tree drawn as a file tree, with the leaf id at the end of each leaf row.
 * The pointer or the focus on a leaf makes it the active leaf, and the path to it shows in the foreground color.
 */
export function StateTree({ label, rows, example }: { label: string; rows: readonly TreeRow[]; example: string }) {
  const [active, setActive] = useState(example);
  const activePath = ['', ...active.split('.').map((_, index, names) => names.slice(0, index + 1).join('.'))];
  const rowIndex = (id: string | undefined) => rows.findIndex((row) => row.id === id);

  return (
    <ul aria-label={label} className="font-mono text-[13px]">
      {rows.map((row, index) => {
        const depth = row.path.length;
        const onPath = activePath[depth] === row.id;

        return (
          <li key={row.id} className="flex h-7 items-stretch">
            {row.path.map((_, level) => {
              // The guide at this level belongs to the parent at `level`.
              // It is on the path from that parent down to its active child.
              const parentOnPath = activePath[level] === row.path.slice(0, level).join('.');
              const activeChild = parentOnPath ? rowIndex(activePath[level + 1]) : -1;
              const own = level === depth - 1;

              return (
                <span key={level} aria-hidden className="relative w-4 shrink-0">
                  {own ? (
                    <>
                      <span className={cn(line, 'top-0 h-1/2', tone(index <= activeChild))} />
                      {!row.last[level] && <span className={cn(line, 'top-1/2 bottom-0', tone(index < activeChild))} />}
                      <span className={cn(line, 'top-1/2 right-0.5 h-px w-auto', tone(onPath))} />
                    </>
                  ) : (
                    !row.last[level] && <span className={cn(line, 'inset-y-0', tone(index < activeChild))} />
                  )}
                </span>
              );
            })}
            {row.leaf ? (
              <button
                type="button"
                aria-pressed={onPath}
                onPointerEnter={() => setActive(row.id)}
                onFocus={() => setActive(row.id)}
                onClick={() => setActive(row.id)}
                className={cn(
                  'flex min-w-0 flex-1 items-center gap-2 rounded-md pl-1 text-left',
                  'transition-colors duration-150 ease-out',
                  onPath ? 'font-medium text-foreground' : 'text-muted-foreground',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 shrink-0 rounded-full transition-colors duration-150 ease-out',
                    onPath ? 'bg-foreground' : 'border border-(--input-hover)',
                  )}
                />
                <span className="truncate">{row.name}</span>
                <span
                  aria-hidden
                  className={cn(
                    'min-w-3 flex-1 border-t transition-colors duration-150 ease-out',
                    onPath ? 'border-solid border-muted-foreground' : 'border-dotted border-(--input-hover)',
                  )}
                />
                <code
                  className={cn(
                    'shrink-0 font-normal transition-colors duration-150 ease-out',
                    onPath && 'bg-foreground text-background',
                  )}
                >
                  {row.id}
                </code>
              </button>
            ) : (
              <span
                className={cn(
                  'flex items-center pl-1',
                  depth > 0 && onPath ? 'font-medium text-foreground' : 'text-muted-foreground',
                )}
              >
                {row.name}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
