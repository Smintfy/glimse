'use client';

import { cn } from 'cn';
import type { MouseEvent } from 'react';
import { forced, isChildOnly, isPreviewing, previewCount, shownEntry, type ForcedState } from '@/app/redesign/_board/scene';
import s from './bench.module.css';
import { TargetIcon } from './icons';
import { Hint, isNarrow, Scroller, type Shared } from './shared';
import { tip } from './tips';

interface MachineRowProps {
  id: string;
  instances: number;
  /** All the instances of the machine are child actors. */
  child: boolean;
  previewing: boolean;
  selected: boolean;
  force?: ForcedState;
  onOpen?(event: MouseEvent<HTMLButtonElement>): void;
}

export function MachineRow({ id, instances, child, previewing, selected, force, onOpen }: MachineRowProps) {
  return (
    <button
      type="button"
      className={s.row}
      data-row
      aria-current={selected || undefined}
      data-force={force}
      {...tip(id, { side: 'below', align: 'start', whenCut: true })}
      onClick={onOpen}
    >
      <span className={s.rowName} data-tip-cut>
        {id}
      </span>
      {instances > 1 && (
        <span className={s.dim}>
          ×{instances}
          <span className={s.visuallyHidden}> instances</span>
        </span>
      )}
      {child && <span className={s.dim}>child</span>}
      {previewing && (
        <span className={s.rowEnd}>
          <TargetIcon className={s.amber} />
          <span className={s.visuallyHidden}>, previewing</span>
        </span>
      )}
    </button>
  );
}

interface ReleaseAllProps {
  count: number;
  force?: ForcedState;
  onRelease?(): void;
}

export function ReleaseAll({ count, force, onRelease }: ReleaseAllProps) {
  return (
    <button
      type="button"
      className={cn(s.row, s.quietRow)}
      data-row
      data-force={force}
      {...tip('Release every preview', { id: 'release-all', keys: 'Esc', align: 'start' })}
      onClick={onRelease}
    >
      Release all
      <span key={count} className={s.count}>
        {count}
      </span>
    </button>
  );
}

export function MachinesColumn({ scene, view, act }: Shared) {
  const count = previewCount(scene);
  const selected = shownEntry(scene, view)?.machine.id;

  function open(event: MouseEvent<HTMLButtonElement>, machineId: string): void {
    act.openMachine(machineId);

    // One column shows at a time there, and a machine that the user opens starts at its states.
    if (isNarrow(event.currentTarget)) act.setTab('states');
  }

  return (
    <div className={s.column} data-column="machines">
      <div className={s.colHead}>
        <div className={s.colTitle}>
          <h3 className={s.colName}>Machines</h3>
          <span className={s.spacer} />
          <span className={s.colCount}>{scene.machines.length}</span>
        </div>
      </div>
      {scene.machines.length === 0 ? (
        <Hint title="No machines yet" />
      ) : (
        <Scroller>
          <ul className={s.rows}>
            {scene.machines.map((machine) => (
              <li key={machine.id}>
                <MachineRow
                  id={machine.id}
                  instances={machine.instances.length}
                  child={isChildOnly(machine)}
                  previewing={isPreviewing(scene, machine)}
                  selected={machine.id === selected}
                  force={forced(view, `machine:${machine.id}`)}
                  onOpen={(event) => open(event, machine.id)}
                />
              </li>
            ))}
          </ul>
        </Scroller>
      )}
      {count > 0 && (
        <div className={s.colFoot}>
          <ReleaseAll count={count} force={forced(view, 'release-all')} onRelease={() => act.release()} />
        </div>
      )}
    </div>
  );
}
