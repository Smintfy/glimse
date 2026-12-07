import type { RegistrySnapshot } from '../types';
import { DOCS_URL } from '../utils/docs';
import type { MachineGroup } from '../utils/model';
import { InfoIcon, LockIcon } from './icons';
import { Dot, Empty, moveRowFocus, Scroller } from './kit';
import { ReleaseFooter } from './release';

interface MachineListProps {
  groups: readonly MachineGroup[];
  snapshot: RegistrySnapshot;
  onOpen(machineId: string): void;
  onReleaseAll(): void;
}

export function MachineList({ groups, snapshot, onOpen, onReleaseAll }: MachineListProps) {
  if (groups.length === 0) {
    return (
      <div className="page">
        <Empty icon={<InfoIcon />} title="No machines yet">
          Read the{' '}
          <a href={DOCS_URL} target="_blank" rel="noreferrer">
            documentation
          </a>{' '}
          to get started.
        </Empty>
      </div>
    );
  }

  return (
    <div className="page" onKeyDown={(event) => moveRowFocus(event, '[data-row]')}>
      <Scroller>
        <ul className="list">
          {groups.map((group) => (
            <li key={group.machineId}>
              <MachineRow
                group={group}
                previewing={group.instances.some((entry) => snapshot.overrides[entry.key])}
                onOpen={onOpen}
              />
            </li>
          ))}
        </ul>
      </Scroller>
      <ReleaseFooter overrides={snapshot.overrides} onReleaseAll={onReleaseAll} />
    </div>
  );
}

function MachineRow({ group, previewing, onOpen }: { group: MachineGroup; previewing: boolean; onOpen(id: string): void }) {
  const instances = group.instances.length;

  return (
    <button
      type="button"
      className="row"
      data-row="machine"
      data-machine={group.machineId}
      data-preview={previewing || undefined}
      // All the instances are child machines, so the page of the machine is read-only.
      data-quiet={group.childrenOnly || undefined}
      onClick={() => onOpen(group.machineId)}
    >
      {previewing && <Dot state="preview" />}
      <span className="name" data-part="row-name" data-full="">
        {group.machineId}
      </span>
      {instances > 1 && (
        <span className="times" data-part="times">
          x{instances}
          <span className="sr-only"> instances</span>
        </span>
      )}
      {group.childrenOnly && (
        <span className="tag" data-part="tag">
          child
        </span>
      )}
      {previewing && (
        <span className="sr-only" data-part="previewing">
          , previewing
        </span>
      )}
      {group.childrenOnly && <LockIcon className="row-end" />}
    </button>
  );
}
