'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';
import { blockedEvents, previewScene, quietScene } from '@/app/redesign/_board/data';
import { noActions, runsOf, type ForcedState, type Scene, type View } from '@/app/redesign/_board/scene';
import { Bar } from './bar';
import { CopyButton, SourcePicker } from './context-tab';
import { RunRow } from './events-tab';
import { LockIcon, WarnIcon } from './icons';
import { Count, Dot, InstanceLabel, Mark, Note } from './kit';
import { MachineRow } from './machine-list';
import { Tabs } from './machine-page';
import type { Mode } from './model';
import { InstanceChip } from './panel';
import { Release } from './release';
import { Keys } from './settings-page';
import { GroupRow, LeafRow } from './states-tab';
import { Tip } from './tip';
import s from './dock.module.css';

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={s.part}>
      <h3 className={s.partTitle}>{title}</h3>
      {children}
    </div>
  );
}

const rest: View = { open: false, page: { kind: 'machines' }, corner: 'bottom-right', collapsed: [], openEntries: [] };
const open: View = { ...rest, open: true };

interface BarSampleProps {
  note: string;
  mode: Mode;
  scene?: Scene;
  view?: View;
  force?: { state: ForcedState; target: string };
  tooltip?: string;
}

function BarSample({ note, mode, scene = quietScene, view = mode === 'closed' ? rest : open, force, tooltip }: BarSampleProps) {
  return (
    <div className={s.partRow} data-tall={tooltip !== undefined || undefined}>
      <Bar scene={scene} view={{ ...view, force, tooltip }} act={noActions} mode={mode} />
      <span className={s.partNote}>{note}</span>
    </div>
  );
}

const [run, repeated] = runsOf(blockedEvents);

export function DockParts() {
  return (
    <div className={cn(s.root, s.parts)} data-layout="parts" data-corner="bottom-right">
      <Part title="Tile">
        <BarSample mode="closed" note="At rest" />
        <BarSample mode="closed" note="Hover" force={{ state: 'hover', target: 'launcher' }} />
        <BarSample mode="closed" note="Pressed, and during a drag" force={{ state: 'active', target: 'launcher' }} />
        <BarSample mode="closed" note="Keyboard focus" force={{ state: 'focus', target: 'launcher' }} />
        <BarSample mode="closed" note="A preview is on" scene={previewScene} />
      </Part>

      <Part title="Toolbar">
        <BarSample mode="bar" note="No panel" />
        <BarSample mode="panel" note="The panel is open" />
        <BarSample mode="panel" note="Settings is open" view={{ ...open, page: { kind: 'settings' } }} />
        <BarSample mode="pick" note="Pick is on" />
        <BarSample mode="bar" note="A preview is on, no panel" scene={previewScene} />
        <BarSample mode="bar" note="Hover" force={{ state: 'hover', target: 'tool:panel' }} />
        <BarSample mode="bar" note="Pressed" force={{ state: 'active', target: 'tool:panel' }} />
        <BarSample mode="bar" note="Tooltip with a shortcut" tooltip="tool:panel" />
      </Part>

      <Part title="Machine row">
        <div className={s.partRow} data-stack>
          <MachineRow name="checkout" />
          <MachineRow name="checkout" force="hover" />
          <MachineRow name="checkout" force="active" />
          <MachineRow name="checkout" force="focus" />
          <MachineRow name="checkout" previewing />
          <MachineRow name="toast" instances={3} />
          <MachineRow name="card-form" child />
        </div>
        <span className={s.partNote}>Rest, hover, pressed, focus, preview, three instances, child</span>
      </Part>

      <Part title="State row">
        <div className={s.partRow} data-stack role="tree" aria-label="Sample states">
          <GroupRow name="payment" depth={0} open />
          <GroupRow name="payment" depth={0} open={false} />
          <LeafRow name="idle" depth={1} recorded fixture />
          <LeafRow name="idle" depth={1} recorded fixture force="hover" />
          <LeafRow name="idle" depth={1} dot="live" recorded fixture />
          <LeafRow name="idle" depth={1} dot="hidden" recorded fixture />
          <LeafRow name="error" depth={1} dot="preview" recorded fixture uses="fixture" />
          <LeafRow name="error" depth={1} dot="preview" fixture uses="fixture" force="hover" />
          <LeafRow name="success" depth={1} unavailable />
          <LeafRow name="idle" depth={1} fixture force="focus" />
        </div>
        <span className={s.partNote}>
          Group open and closed. Leaf at rest, hover, live, live under a preview, previewed from the fixture, the same with hover, no data, focus
        </span>
      </Part>

      <Part title="Tabs">
        <Tabs tab="states" baseId="part-a" events={0} />
        <Tabs tab="context" baseId="part-b" events={5} />
        <Tabs tab="events" baseId="part-c" events={5} force={{ tab: 'states', state: 'hover' }} />
        <span className={s.partNote}>The selected tab has the fill. The fill slides to the next tab in 200ms</span>
      </Part>

      <Part title="Context controls">
        <div className={s.well}>
          <div className={s.wellBar}>
            <SourcePicker selected="recorded" available={{ recorded: true, fixture: true, live: true }} />
            <span className={s.spacer} />
            <CopyButton view={rest} action="json" />
            <CopyButton view={rest} action="context" force="hover" />
          </div>
          <div className={s.wellBar}>
            <SourcePicker selected="fixture" available={{ recorded: false, fixture: true, live: true }} force="hover" />
            <span className={s.spacer} />
            <CopyButton view={rest} action="json" status="ok" />
            <CopyButton view={rest} action="context" force="focus" />
          </div>
          <div className={s.wellBar}>
            <SourcePicker selected="live" />
          </div>
        </div>
        <span className={s.partNote}>The source of a preview at rest and under the pointer, then a context with no choice of source. Copy at rest, hover, copied, focus</span>
      </Part>

      <Part title="Blocked event">
        <div className={s.well}>
          <ol className={s.events}>
            <RunRow run={run} open={false} instance={{ name: 'checkout', ordinal: undefined }} foreign={false} />
            <RunRow run={repeated ?? run} open={false} instance={{ name: 'toast', ordinal: 2 }} foreign force="hover" />
            <RunRow run={run} open instance={{ name: 'checkout', ordinal: undefined }} foreign={false} />
          </ol>
        </div>
      </Part>

      <Part title="Marks, counts and keys">
        <div className={s.partRow}>
          <Mark letter="R" />
          <Mark letter="F" />
          <Mark letter="F" used />
          <span className={s.partNote}>Recording, fixture, the source in use</span>
        </div>
        <div className={s.partRow}>
          <Dot kind="live" />
          <Dot kind="hidden" />
          <Dot kind="preview" />
          <span className={s.partNote}>Live, live under a preview, previewed</span>
        </div>
        <div className={s.partRow}>
          <Count value={4} />
          <Count value={12} />
          <span className={s.tag}>child</span>
          <InstanceChip ordinal={2}>
            <select aria-label="Instance" defaultValue="2">
              <option>2</option>
            </select>
          </InstanceChip>
          <InstanceChip name="sidebar" previewing />
          <InstanceLabel name="card-form" ordinal={undefined} />
          <InstanceLabel name="toast" ordinal={2} />
          <Keys keys={['⌥S']} />
          <Keys keys={['↑', '↓']} />
        </div>
      </Part>

      <Part title="Notes and release">
        <Note icon={<LockIcon />}>
          A child of <code>checkout</code>. Its states are read-only.
        </Note>
        <Note tone="warn" icon={<WarnIcon />}>
          No recording or fixture for this state, so the preview uses the live context.
        </Note>
        <div className={s.partRow} data-stack>
          <Release count={3} />
          <Release count={3} force="hover" />
        </div>
      </Part>

      <Part title="Tooltip and pick">
        <div className={s.partRow} data-tall>
          <span className={s.host}>
            <span className={s.chip}>With a shortcut</span>
            <Tip label="Machines" keys="⌥S" open />
          </span>
          <span className={s.host}>
            <span className={s.chip}>A failure</span>
            <Tip label="Copy failed" tone="danger" open />
          </span>
        </div>
        <div className={s.partRow}>
          <span className={s.pickSample}>
            <span className={s.pickFrame}>
              <span className={s.pickName}>checkout</span>
            </span>
          </span>
          <span className={s.partNote}>The frame of the Pick tool</span>
        </div>
      </Part>
    </div>
  );
}
