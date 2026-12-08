import { cn } from '@/lib/utils';
import type { ComponentProps } from 'react';

/**
 * The mouse cursor of a docs demo. A script moves it with a transform and sets its data attributes:
 * `data-visible` fades it in, and `data-pressed` makes it smaller during a press.
 */
export function DemoCursor({ className, ...props }: Omit<ComponentProps<'div'>, 'children'>) {
  return (
    <div aria-hidden className={cn('group pointer-events-none absolute top-0 left-0 z-10', className)} {...props}>
      {/* The script moves the outer element. The span shows and hides the cursor, and the svg makes the press. */}
      {/* The margins of the svg put the tip at the origin of the outer element, so each scale keeps the tip in place. */}
      {/* The span is a flow root, because the top margin of the svg would otherwise move the span 2 px up from the tip. */}
      {/* A demo plays also with reduced motion, so the span then only fades. */}
      <span className="flow-root origin-top-left scale-90 opacity-0 transition-[opacity,scale] duration-150 ease-out-strong group-data-visible:scale-100 group-data-visible:opacity-100 group-data-visible:duration-250 motion-reduce:scale-100">
        <svg
          viewBox="0 0 20 24"
          width="20"
          height="24"
          className="-mt-0.5 -ml-[3px] origin-[3px_2px] drop-shadow-sm transition-[scale] duration-150 ease-out-strong group-data-pressed:scale-90"
        >
          <path
            d="M3 2 L3 19 L7.5 14.8 L10.4 21.4 L13.3 20.1 L10.5 13.6 L16.4 13.6 Z"
            fill="#0a0a0a"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </div>
  );
}
