import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';

interface StageProps {
  /** Names the stage for the screenshot script. */
  id?: string;
  title?: string;
  note?: string;
  /** A fixed height in px, for a stage that anchors the overlay in a corner. A stage in flow takes the height of its content. */
  height?: number;
  /** A live stage takes clicks and keys. A specimen is inert. */
  live?: boolean;
  className?: string;
  children: ReactNode;
}

const dots: CSSProperties = {
  backgroundImage: 'radial-gradient(var(--input) 0.75px, transparent 0.75px)',
  backgroundSize: '12px 12px',
};

/** A piece of a page with the overlay on it. */
export function Stage({ id, title, note, height, live = false, className, children }: StageProps) {
  return (
    <figure className="flex min-w-0 flex-col" data-stage={id}>
      <div
        className={cn(
          'relative flex items-end justify-end overflow-hidden rounded-xl bg-background shadow-edge',
          height === undefined ? 'grow p-5' : 'flex-none',
          className,
        )}
        style={{ ...dots, height }}
        inert={!live}
      >
        {children}
      </div>
      {title !== undefined && (
        <figcaption className="mt-2.5 px-0.5 text-xs leading-relaxed text-muted-foreground">
          <span className="block text-[13px] font-medium text-foreground">{title}</span>
          {note}
        </figcaption>
      )}
    </figure>
  );
}
