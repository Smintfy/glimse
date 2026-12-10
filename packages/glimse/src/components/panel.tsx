import { useId } from 'react';
import type { ReactNode, Ref } from 'react';
import { useFullText } from '../hooks/use-full-text';
import { usePathname } from '../hooks/use-pathname';
import type { RegistrySnapshot } from '../types';
import type { InstanceEntry, MachineGroup, PanelPage } from '../utils/model';
import { BackIcon, CloseIcon, PickerIcon } from './icons';
import { ChoiceSelect, Count } from './kit';
import { Hinted } from './tip';

interface PanelProps {
  /** Only the panel that shows has the id. The toolbar points to it, and focus goes into it. */
  id: string | undefined;
  panelRef: Ref<HTMLElement>;
  page: PanelPage['kind'];
  /** The panel is in its exit transition. */
  closing: boolean;
  /** The content of the header: a title, and the parts after it. */
  header: ReactNode;
  children: ReactNode;
}

export function Panel(props: PanelProps) {
  const { full, handlers } = useFullText();

  return (
    // Focus lands on the panel only as a fallback, and the controls inside show where it is.
    <section
      ref={props.panelRef}
      id={props.id}
      className="panel"
      data-page={props.page}
      data-closing={props.closing || undefined}
      aria-label="Glimse"
      tabIndex={-1}
      {...handlers}
    >
      <header className="header">{props.header}</header>
      {props.children}
      {full && (
        // The row has the whole name already, so a screen reader does not get the tip.
        <span
          className="full-text"
          role="tooltip"
          aria-hidden="true"
          data-part="full-text"
          data-under={full.under || undefined}
          style={{ left: full.left, top: full.top, maxWidth: full.maxWidth }}
        >
          {full.text}
        </span>
      )}
    </section>
  );
}

/** The header of the machine list: the number of machines, and the path of the page at the far end. */
export function ListHeader({ machines }: { machines: number }) {
  const pathname = usePathname();

  return (
    <div className="heading">
      <h2 className="title">Machines</h2>
      {machines > 0 && <Count value={machines} label={machines === 1 ? 'machine' : 'machines'} />}
      {pathname !== '' && (
        <span className="path" data-part="path" title={pathname}>
          <bdi>{pathname}</bdi>
        </span>
      )}
    </div>
  );
}

export function SettingsHeader() {
  return <h2 className="title">Settings</h2>;
}

interface BackButtonProps {
  /** The value of `data-tip`. The two panels can show together while one closes, so each has its own. */
  target: string;
  /** The name of the page that Back goes to. */
  label: string;
  onBack: () => void;
}

function BackButton({ target, label, onBack }: BackButtonProps) {
  return (
    <Hinted target={target} label={label} side="below" align="start">
      <button type="button" className="icon-button" onClick={onBack} aria-label="Back">
        <BackIcon />
      </button>
    </Hinted>
  );
}

export function ShortcutsHeader({ onBack }: { onBack: () => void }) {
  return (
    <>
      <BackButton target="back-to-settings" label="Settings" onBack={onBack} />
      <div className="heading">
        <h2 className="title">Keyboard shortcuts</h2>
      </div>
    </>
  );
}

interface MachineHeaderProps {
  group: MachineGroup;
  instance: InstanceEntry;
  overrides: RegistrySnapshot['overrides'];
  onBack: () => void;
  onPickInstance: (instanceKey: string) => void;
  /** Undefined for the panel at the toolbar, which the toolbar closes. */
  onClose: (() => void) | undefined;
}

export function MachineHeader({ group, instance, overrides, onBack, onPickInstance, onClose }: MachineHeaderProps) {
  return (
    <>
      <BackButton target="back" label="Machines" onBack={onBack} />
      <div className="heading">
        <h2 className="title" data-code="" data-full="">
          {group.machineId}
        </h2>
        <InstanceControl group={group} instance={instance} overrides={overrides} onPick={onPickInstance} />
      </div>
      {onClose && (
        <Hinted target="close" label="Close" side="below" align="end">
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" data-part="close">
            <CloseIcon />
          </button>
        </Hinted>
      )}
    </>
  );
}

interface InstanceControlProps {
  group: MachineGroup;
  instance: InstanceEntry;
  overrides: RegistrySnapshot['overrides'];
  onPick: (instanceKey: string) => void;
}

/** The instance that the page shows, after the id of the machine. */
function InstanceControl({ group, instance, overrides, onPick }: InstanceControlProps) {
  const previewingId = useId();
  const previewing = overrides[instance.key] !== undefined;
  // The title says the id of the machine, so the control repeats no name that is the same.
  const name = instance.name === group.machineId ? undefined : instance.name;

  const status = previewing && (
    <span className="sr-only" id={previewingId}>
      Previewing
    </span>
  );

  if (group.instances.length === 1) {
    // A label from the app names the instance even when the machine has no other instance to pick.
    if (name === undefined) {
      return null;
    }

    return (
      <span className="instance" data-static="">
        <span className="instance-text" data-full="">
          {name}
        </span>
        {status}
      </span>
    );
  }

  return (
    <span className="instance">
      {name !== undefined && (
        <span className="instance-text" data-full="">
          {name}
        </span>
      )}
      {/* The control shows the number alone after the title. In its menu each option is a full label. */}
      <span className="ordinal" data-alone={name === undefined ? '' : undefined}>
        {instance.ordinal}
      </span>
      {status}
      <PickerIcon />
      <ChoiceSelect
        label="Instance"
        describedBy={previewing ? previewingId : undefined}
        value={instance.key}
        // An option holds only text, so the text says which instances have a preview.
        choices={group.instances.map((entry) => ({
          value: entry.key,
          label: overrides[entry.key] ? `${entry.label} (preview)` : entry.label,
        }))}
        onSelect={onPick}
      />
    </span>
  );
}
