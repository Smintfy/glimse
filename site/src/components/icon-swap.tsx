import type { ComponentProps, ReactNode } from 'react';

export const SWAP_ICON =
  'flex transition-[scale,opacity,filter]! duration-200! ease-out-strong! [grid-area:1/1] motion-reduce:transition-none!';

const HIDDEN = 'scale-25 opacity-0 blur-xs';

export function IconSwap({ swapped, from, to, className = '', ...props }: ComponentProps<'span'> & { swapped: boolean; from: ReactNode; to: ReactNode }) {
  return (
    <span {...props} className={`grid place-items-center ${className}`}>
      <span aria-hidden className={`${SWAP_ICON} ${swapped ? HIDDEN : ''}`}>
        {from}
      </span>
      <span aria-hidden className={`${SWAP_ICON} ${swapped ? '' : HIDDEN}`}>
        {to}
      </span>
    </span>
  );
}
