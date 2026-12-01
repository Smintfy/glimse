'use client';

import { forced, isChildOnly, isPreviewing, type ForcedState } from '@/app/redesign/_board/scene';
import { InfoIcon, LockIcon } from './icons';
import { Dot, Empty, moveFocus, Scroller, type Shared } from './kit';
import { DOCS_URL } from './model';
import { ReleaseFooter } from './release';
import s from './dock.module.css';

interface MachineRowProps {
  name: string;
  /** The number of instances. The row shows it when the machine has more than one. */
  instances?: number;
  /** All the instances are child actors, so the page of the machine is read-only. */
  child?: boolean;
  previewing?: boolean;
  force?: ForcedState;
  onClick?(): void;
}

export function MachineRow({ name, instances = 1, child = false, previewing = false, force, onClick }: MachineRowProps) {
  return (
    <button type="button" className={s.row} data-preview={previewing || undefined} data-quiet={child || undefined} data-force={force} onClick={onClick}>
      {previewing && (
        <>
          <Dot kind="preview" />
          <span className={s.srOnly}>Preview: </span>
        </>
      )}
      <span className={s.name} data-full>
        {name}
      </span>
      {instances > 1 && (
        <span className={s.times}>
          x{instances}
          <span className={s.srOnly}> instances</span>
        </span>
      )}
      {child && <span className={s.tag}>child</span>}
      {child && <LockIcon className={s.rowEnd} />}
    </button>
  );
}

export function MachineList(props: Shared) {
  const { scene, view, act } = props;

  function open(machineId: string): void {
    // A machine page opens on its states. A tab of the last machine does not stay.
    if (view.tab !== undefined && view.tab !== 'states') act.setTab('states');
    act.openMachine(machineId);
  }

  if (scene.machines.length === 0) {
    return (
      <Empty icon={<InfoIcon />} title="No machines yet">
        Read the{' '}
        <a href={DOCS_URL} target="_blank" rel="noreferrer">
          documentation
        </a>{' '}
        to get started.
      </Empty>
    );
  }

  return (
    <>
      <Scroller>
        <ul className={s.list} onKeyDown={(event) => moveFocus(event, 'button')}>
          {scene.machines.map((machine) => (
            <li key={machine.id}>
              <MachineRow
                name={machine.id}
                instances={machine.instances.length}
                child={isChildOnly(machine)}
                previewing={isPreviewing(scene, machine)}
                force={forced(view, `machine:${machine.id}`)}
                onClick={() => open(machine.id)}
              />
            </li>
          ))}
        </ul>
      </Scroller>
      <ReleaseFooter {...props} />
    </>
  );
}
