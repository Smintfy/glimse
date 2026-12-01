'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';
import { BackIcon, CloseIcon, PickerIcon } from '@/app/redesign/_board/icons';
import { forced, type Entry, type ForcedState } from '@/app/redesign/_board/scene';
import { Tip, type Shared } from './kit';
import s from './slate.module.css';

export type PageKind = 'machines' | 'machine' | 'settings';

export function Header({ scene, view, act, entry, page }: Shared & { entry: Entry | undefined; page: PageKind }) {
  return (
    <header className={s.header} data-back={page !== 'machines' || undefined} data-line={page !== 'machine' || undefined}>
      {page !== 'machines' && (
        <span className={cn(s.tipHost, s.backHost)}>
          <button type="button" className={s.iconButton} aria-label="Back" data-force={forced(view, 'back')} onClick={act.back}>
            <BackIcon />
          </button>
          <Tip label="Back" side="below" align="start" open={view.tooltip === 'back'} />
        </span>
      )}
      {entry ? (
        <>
          <h2 className={s.title} data-code>
            {entry.machine.id}
          </h2>
          <InstanceOf scene={scene} view={view} act={act} entry={entry} />
        </>
      ) : (
        <h2 className={s.title}>{page === 'settings' ? 'Settings' : 'Machines'}</h2>
      )}
      {page === 'machines' && scene.machines.length > 0 && (
        <span className={s.count}>
          {scene.machines.length}
          <span className={s.visuallyHidden}> machines</span>
        </span>
      )}
      <span className={s.spacer} />
      <span className={cn(s.tipHost, s.closeHost)}>
        <button type="button" className={s.iconButton} aria-label="Close" data-force={forced(view, 'close')} onClick={() => act.setOpen(false)}>
          <CloseIcon />
        </button>
        <Tip label="Close" keys={scene.shortcut} side="below" align="end" open={view.tooltip === 'close'} />
      </span>
    </header>
  );
}

/** The part of the label of an instance that the title does not say: `2` for `toast · 2`. */
export function instanceName(machineId: string, label: string): string {
  const prefix = `${machineId} · `;

  return label.startsWith(prefix) ? label.slice(prefix.length) : label;
}

function InstanceOf({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const { machine, instance } = entry;
  const previewing = scene.previews[instance.key] !== undefined;

  if (machine.instances.length === 1) {
    return instance.labelled ? <InstanceChip name={instanceName(machine.id, instance.label)} previewing={previewing} /> : null;
  }

  return (
    <InstanceChip name={instanceName(machine.id, instance.label)} previewing={previewing} force={forced(view, 'instance')}>
      <select aria-label="Instance" value={instance.key} onChange={(event) => act.pickInstance(event.target.value)}>
        {machine.instances.map((other) => (
          <option key={other.key} value={other.key}>
            {scene.previews[other.key] ? `${other.label} (preview)` : other.label}
          </option>
        ))}
      </select>
    </InstanceChip>
  );
}

interface InstanceChipProps {
  name: string;
  previewing: boolean;
  force?: ForcedState;
  /** The native select of a machine with more than one instance. Without it, the chip is a plain label. */
  children?: ReactNode;
}

/** The instance that the page shows, after the name of the machine. */
export function InstanceChip({ name, previewing, force, children }: InstanceChipProps) {
  return (
    <span className={s.instance} data-static={children === undefined || undefined} data-force={force}>
      <span className={s.instanceDot} data-previewing={previewing || undefined} />
      <span className={s.instanceText}>{name}</span>
      {previewing && <span className={s.visuallyHidden}>Previewing</span>}
      {children !== undefined && <PickerIcon size={14} />}
      {children}
    </span>
  );
}
