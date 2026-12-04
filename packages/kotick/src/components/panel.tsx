import { useId, type ReactNode, type Ref } from 'react';
import { useFullText } from '../hooks/use-full-text';
import { usePathname } from '../hooks/use-pathname';
import type { RegistrySnapshot } from '../types';
import type { InstanceEntry, MachineGroup, PanelPage } from '../utils/model';
import { BackIcon, PickerIcon } from './icons';
import { Count, Dot } from './kit';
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
      aria-label="Kotick"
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
  onBack(): void;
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

export function ShortcutsHeader({ onBack }: { onBack(): void }) {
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
  onBack(): void;
  onPickInstance(instanceKey: string): void;
}

export function MachineHeader({ group, instance, overrides, onBack, onPickInstance }: MachineHeaderProps) {
  return (
    <>
      <BackButton target="back" label="Machines" onBack={onBack} />
      <div className="heading">
        <h2 className="title" data-code="" data-full="">
          {group.machineId}
        </h2>
        <InstanceControl group={group} instance={instance} overrides={overrides} onPick={onPickInstance} />
      </div>
    </>
  );
}

interface InstanceControlProps {
  group: MachineGroup;
  instance: InstanceEntry;
  overrides: RegistrySnapshot['overrides'];
  onPick(instanceKey: string): void;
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
    if (name === undefined) return null;

    return (
      <span className="instance" data-static="">
        {previewing && <Dot state="preview" />}
        <span className="instance-text">{name}</span>
        {status}
      </span>
    );
  }

  return (
    <span className="instance">
      {previewing && <Dot state="preview" />}
      {name !== undefined && <span className="instance-text">{name}</span>}
      {/* The control shows the number alone after the title. In its menu each option is a full label. */}
      <span className="ordinal" data-alone={name === undefined ? '' : undefined}>
        {instance.ordinal}
      </span>
      {status}
      <PickerIcon />
      <select
        aria-label="Instance"
        aria-describedby={previewing ? previewingId : undefined}
        value={instance.key}
        onChange={(event) => onPick(event.target.value)}
      >
        {group.instances.map((entry) => (
          // An option holds only text, so the text says which instances have a preview.
          <option key={entry.key} value={entry.key}>
            {overrides[entry.key] ? `${entry.label} (preview)` : entry.label}
          </option>
        ))}
      </select>
    </span>
  );
}
