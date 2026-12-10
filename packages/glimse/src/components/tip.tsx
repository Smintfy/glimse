import { createContext, useContext } from 'react';
import type { CSSProperties, ReactNode } from 'react';

/** The target whose tooltip shows, from useTooltips(). */
const ShownTip = createContext<string | undefined>(undefined);

export const TipProvider = ShownTip.Provider;

interface TipProps {
  /** For the aria-describedby of a control whose tooltip says more than its name. */
  id?: string;
  /** The value of the `data-tip` attribute of the control. The tooltip shows while the pointer or the keyboard focus is on that control. */
  target: string;
  label: string;
  /** The shortcut of the control. */
  keys?: string;
  align?: 'start' | 'center' | 'end';
  /** `away` is the side of the toolbar where the panel opens. */
  side?: 'above' | 'below' | 'left' | 'right' | 'away';
  tone?: 'danger';
  /** The tooltip shows with no pointer, as the status of a copy action does. */
  open?: boolean;
  style?: CSSProperties;
}

/** A control has its accessible name already, so a screen reader gets a tooltip only as the description of a control that names it. */
export function Tip({ id, target, label, keys, align = 'center', side = 'above', tone, open = false, style }: TipProps) {
  const shown = useContext(ShownTip) === target || open;

  return (
    <span
      id={id}
      className="tip"
      role="tooltip"
      aria-hidden="true"
      data-for={target}
      data-align={align}
      data-side={side}
      data-tone={tone}
      data-open={shown || undefined}
      style={style}
    >
      {label}
      {keys !== undefined && (
        // A real space, so that the text of the tooltip is `Close Alt+S`. The gap of the tooltip is the space that shows.
        <>
          {' '}
          <kbd>{keys}</kbd>
        </>
      )}
    </span>
  );
}

interface HintedProps extends TipProps {
  className?: string;
  children: ReactNode;
}

/** A control with its tooltip. The host takes the pointer, so the tooltip shows for a control that is off too. */
export function Hinted({ className, children, ...tip }: HintedProps) {
  return (
    <span className={className === undefined ? 'host' : `host ${className}`} data-tip={tip.target}>
      {children}
      <Tip {...tip} />
    </span>
  );
}
