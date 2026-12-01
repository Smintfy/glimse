'use client';

import { cn } from 'cn';
import { AlertIcon, EyeIcon, GearIcon, SealIcon, WindowIcon } from '@/app/redesign/_board/icons';
import {
  forced,
  isChildOnly,
  isUndeclared,
  leafKey,
  previewCount,
  shownLeavesOf,
  type ForcedState,
  type Machine,
  type Scene,
} from '@/app/redesign/_board/scene';
import { moveFocus, Scroller, Tip, type Shared } from './kit';
import s from './slate.module.css';

/** What the app shows for a machine now. The list has it in place of a count of states. */
export type Shows =
  | { kind: 'live' | 'preview'; key: string; more: number }
  | { kind: 'instances' | 'previews'; count: number }
  | { kind: 'none' | 'undeclared' };

export function showsOf(scene: Scene, machine: Machine): Shows {
  if (machine.instances.length > 1) {
    const previews = machine.instances.filter((instance) => scene.previews[instance.key] !== undefined).length;

    return previews > 0 ? { kind: 'previews', count: previews } : { kind: 'instances', count: machine.instances.length };
  }

  const [instance] = machine.instances;
  const leaves = shownLeavesOf(scene, instance);

  if (leaves.length === 0) return { kind: isUndeclared({ machine, instance }) ? 'undeclared' : 'none' };

  return { kind: scene.previews[instance.key] ? 'preview' : 'live', key: leafKey(leaves[0]), more: leaves.length - 1 };
}

export function ShowsLabel({ shows }: { shows: Shows }) {
  switch (shows.kind) {
    case 'live':
    case 'preview':
      return (
        <span className={s.shows} data-kind={shows.kind}>
          {shows.kind === 'live' ? <span className={s.dot} /> : <EyeIcon size={14} />}
          <span className={s.visuallyHidden}>{shows.kind === 'live' ? 'Live: ' : 'Preview: '}</span>
          <code>{shows.key}</code>
          {shows.more > 0 && <span className={s.more}>+{shows.more}</span>}
        </span>
      );
    case 'previews':
      return (
        <span className={s.shows} data-kind="previews">
          <EyeIcon size={14} />
          {shows.count === 1 ? '1 preview' : `${shows.count} previews`}
        </span>
      );
    case 'instances':
      return (
        <span className={s.shows} data-kind="instances">
          {shows.count} instances
        </span>
      );
    case 'undeclared':
      return (
        <span className={s.shows} data-kind="undeclared">
          <AlertIcon size={14} />
          Undeclared
        </span>
      );
    case 'none':
      return (
        <span className={s.shows} data-kind="none">
          No states
        </span>
      );
  }
}

interface MachineRowProps {
  name: string;
  /** The number of instances. The row shows it when the machine has more than one. */
  instances: number;
  child: boolean;
  shows: Shows;
  force?: ForcedState;
  onClick?(): void;
}

export function MachineRow({ name, instances, child, shows, force, onClick }: MachineRowProps) {
  return (
    <button type="button" className={s.machineRow} data-force={force} onClick={onClick}>
      <span className={s.machineName}>{name}</span>
      {instances > 1 && (
        <span className={s.times}>
          ×{instances}
          <span className={s.visuallyHidden}> instances</span>
        </span>
      )}
      {child && <span className={s.tag}>child</span>}
      <span className={s.spacer} />
      <ShowsLabel shows={shows} />
    </button>
  );
}

export function MachineList({ scene, view, act }: Shared) {
  const count = previewCount(scene);

  function open(machineId: string): void {
    // A machine page opens on its states. A tab of the last machine does not stay.
    if (view.tab !== undefined && view.tab !== 'states') act.setTab('states');
    act.openMachine(machineId);
  }

  return (
    <>
      {scene.machines.length === 0 ? (
        <div className={s.empty}>
          <span className={s.emptyMark}>
            <SealIcon size={20} />
          </span>
          <h3 className={s.emptyTitle}>No machines yet</h3>
          <p>
            Hooks from <code>kotick/xstate</code> and <code>kotick/reducer</code> register their machines as they mount.{' '}
            <code>connect()</code> registers XState actors created outside React.
          </p>
        </div>
      ) : (
        <Scroller>
          <ul className={s.list} onKeyDown={(event) => moveFocus(event, 'button')}>
            {scene.machines.map((machine) => (
              <li key={machine.id}>
                <MachineRow
                  name={machine.id}
                  instances={machine.instances.length}
                  child={isChildOnly(machine)}
                  shows={showsOf(scene, machine)}
                  force={forced(view, `machine:${machine.id}`)}
                  onClick={() => open(machine.id)}
                />
              </li>
            ))}
          </ul>
        </Scroller>
      )}
      <footer className={s.strip}>
        <span className={cn(s.tipHost, s.pathHost)}>
          <span className={s.slot}>
            <WindowIcon />
          </span>
          <span className={s.pathText}>
            <bdi>{scene.pathname}</bdi>
          </span>
          <Tip label={<code>{scene.pathname}</code>} align="start" />
        </span>
        {count > 0 && (
          <span className={s.tipHost}>
            <button type="button" className={s.textButton} data-tone="accent" data-force={forced(view, 'release-all')} onClick={() => act.release()}>
              Release all
              <span key={count} className={s.count} data-size="small" data-tone="accent" data-bump>
                {count}
              </span>
            </button>
            <Tip label="Release every preview" keys="Esc" align="end" open={view.tooltip === 'release-all'} />
          </span>
        )}
        <span className={s.tipHost}>
          <button type="button" className={s.iconButton} aria-label="Settings" data-force={forced(view, 'settings')} onClick={act.openSettings}>
            <GearIcon />
          </button>
          <Tip label="Settings" align="end" open={view.tooltip === 'settings'} />
        </span>
      </footer>
    </>
  );
}
