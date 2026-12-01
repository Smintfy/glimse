'use client';

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { PickerIcon } from '@/app/redesign/_board/icons';
import { forced, shownEntry, type Entry, type ForcedState } from '@/app/redesign/_board/scene';
import { useFullText } from './full-text';
import { BackIcon } from './icons';
import { Count, Dot, type Shared } from './kit';
import { MachineList } from './machine-list';
import { MachinePage } from './machine-page';
import { instanceParts, plainLabel } from './model';
import { SettingsPage } from './settings-page';
import { Hinted } from './tip';
import s from './dock.module.css';

export type PageKind = 'machines' | 'machine' | 'settings';

interface InstanceChipProps {
  /** The label that the app gave to the instance. Undefined when the instance has only the name of its machine, which the title says. */
  name?: string;
  /** The place of the instance among the instances of its machine, for a machine with more than one. */
  ordinal?: number;
  previewing?: boolean;
  force?: ForcedState;
  /** The native select of a machine with more than one instance. Without it, the label is plain text. */
  children?: ReactNode;
}

/** The instance that the page shows, after the name of the machine. */
export function InstanceChip({ name, ordinal, previewing = false, force, children }: InstanceChipProps) {
  return (
    <span className={s.instance} data-static={children === undefined || undefined} data-force={force}>
      {previewing && <Dot kind="preview" />}
      {name !== undefined && <span className={s.instanceText}>{name}</span>}
      {ordinal !== undefined && (
        // The control shows the number alone, after the title. In its menu each option is a full label.
        <span className={s.ordinal} data-alone={name === undefined || undefined}>
          {ordinal}
        </span>
      )}
      {previewing && <span className={s.srOnly}>Previewing</span>}
      {children !== undefined && <PickerIcon size={12} />}
      {children}
    </span>
  );
}

function InstanceOf({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const { machine, instance } = entry;
  const previewing = scene.previews[instance.key] !== undefined;
  const parts = instanceParts(scene, instance.key);
  const name = parts.name === machine.id ? undefined : parts.name;

  // The only instance of a machine has a label only when the app gave it one.
  if (machine.instances.length === 1) return name !== undefined && instance.labelled ? <InstanceChip name={name} previewing={previewing} /> : null;

  return (
    <InstanceChip name={name} ordinal={parts.ordinal} previewing={previewing} force={forced(view, 'instance')}>
      <select aria-label="Instance" value={instance.key} onChange={(event) => act.pickInstance(event.target.value)}>
        {machine.instances.map((other) => {
          const label = plainLabel(instanceParts(scene, other.key));

          return (
            <option key={other.key} value={other.key}>
              {scene.previews[other.key] ? `${label} (preview)` : label}
            </option>
          );
        })}
      </select>
    </InstanceChip>
  );
}

function Header({ scene, view, act, entry, page }: Shared & { entry: Entry | undefined; page: PageKind }) {
  if (entry) {
    return (
      <header className={s.header}>
        <Hinted view={view} target="back" label="Machines" side="below" align="start">
          <button type="button" className={s.iconButton} aria-label="Back to the machines" data-force={forced(view, 'back')} onClick={act.back}>
            <BackIcon />
          </button>
        </Hinted>
        <div className={s.heading}>
          <h2 className={s.title} data-code data-full>
            {entry.machine.id}
          </h2>
          <InstanceOf scene={scene} view={view} act={act} entry={entry} />
        </div>
      </header>
    );
  }

  if (page === 'settings') {
    return (
      <header className={s.header}>
        <h2 className={s.title}>Settings</h2>
      </header>
    );
  }

  return (
    <header className={s.header}>
      <div className={s.heading}>
        <h2 className={s.title}>Machines</h2>
        {scene.machines.length > 0 && <Count value={scene.machines.length} label="machines" />}
        <span className={s.path} title={scene.pathname}>
          <bdi>{scene.pathname}</bdi>
        </span>
      </div>
    </header>
  );
}

export function Panel(props: Shared & { closing: boolean }) {
  const { scene, view, act, closing } = props;
  const entry = shownEntry(scene, view);
  const page: PageKind = view.page.kind === 'settings' ? 'settings' : entry ? 'machine' : 'machines';
  const pageKey = entry ? entry.instance.key : page;
  const panelRef = useRef<HTMLElement>(null);
  const focusInside = useRef(false);
  const fullText = useFullText(panelRef);

  // A new page removes the row that had the focus. The panel takes the focus, so that its keys still work.
  useEffect(() => {
    if (focusInside.current && document.activeElement === document.body) panelRef.current?.focus({ preventScroll: true });
  }, [pageKey]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.defaultPrevented || event.target instanceof HTMLSelectElement) return;

    if (page !== 'machine' || event.altKey || event.ctrlKey || event.metaKey) return;

    if (event.key === '[' || event.key === ']') {
      event.preventDefault();
      act.cycleMachine(event.key === ']' ? 1 : -1);
    }
  }

  return (
    <section
      ref={panelRef}
      className={s.panel}
      aria-label="Kotick"
      tabIndex={-1}
      data-page={page}
      data-closing={closing || undefined}
      inert={closing}
      onKeyDown={onKeyDown}
      {...fullText.handlers}
      onFocus={(event) => {
        focusInside.current = true;
        fullText.handlers.onFocus(event);
      }}
      onBlur={(event) => {
        focusInside.current = event.currentTarget.contains(event.relatedTarget);
        fullText.handlers.onBlur();
      }}
    >
      <Header {...props} entry={entry} page={page} />
      <div key={pageKey} className={s.page}>
        {page === 'settings' ? <SettingsPage scene={scene} /> : entry ? <MachinePage {...props} entry={entry} /> : <MachineList {...props} />}
      </div>
      {fullText.tip}
    </section>
  );
}
