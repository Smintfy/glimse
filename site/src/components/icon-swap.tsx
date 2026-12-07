import type { ComponentProps, ReactNode } from 'react';

/**
 * The classes of an icon in a swap. The theme switcher uses them with its own variants for the hidden state.
 * A theme change turns off all transitions for a frame with `transition: none !important` on `*`.
 * The `!` keeps this transition in that frame, so the icon of the theme switcher also swaps with motion.
 */
export const SWAP_ICON =
  'flex transition-[scale,opacity,filter]! duration-200! ease-out-strong! [grid-area:1/1] motion-reduce:transition-none!';

const HIDDEN = 'scale-25 opacity-0 blur-xs';

/**
 * Shows `from`, or `to` when `swapped` is true, in one grid cell.
 * The new icon scales up from a quarter of its size and the old icon scales down, and a small blur joins the two.
 * Both icons stay mounted, so a quick second swap turns back from the current frame.
 */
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
