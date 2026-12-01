import type { ReactNode, Ref } from 'react';
import type { PanelPage } from '../utils/model';
import { BackIcon } from './icons';
import { Hinted } from './tip';

interface PanelProps {
  id: string;
  panelRef: Ref<HTMLElement>;
  page: PanelPage['kind'];
  title: string;
  chips?: ReactNode;
  onBack: (() => void) | undefined;
  /** The panel is in its exit transition. */
  closing: boolean;
  children: ReactNode;
}

export function Panel(props: PanelProps) {
  return (
    // Focus lands on the panel only as a fallback, and the controls inside show where it is.
    <section
      ref={props.panelRef}
      id={props.id}
      className="panel"
      data-page={props.page}
      data-closing={props.closing || undefined}
      aria-label="Kotick"
      tabIndex={-1}
    >
      <header className="header">
        {props.onBack && (
          <Hinted target="back" label="Machines" side="below" align="start">
            <button type="button" className="icon-button" onClick={props.onBack} aria-label="Back">
              <BackIcon />
            </button>
          </Hinted>
        )}
        <div className="heading">
          <h2 className="title" data-code={props.page === 'machine' || undefined}>
            {props.title}
          </h2>
          {props.chips}
        </div>
      </header>
      <div className="page">{props.children}</div>
    </section>
  );
}
