'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';
import {
  blockedEvents,
  checkout,
  crowdedScene,
  emptyScene,
  previewScene,
  quietScene,
  stateless,
  undeclaredReducer,
  withMachines,
} from '@/app/redesign/_board/data';
import { AlertIcon, CloseIcon, EyeIcon, GearIcon, LockIcon } from '@/app/redesign/_board/icons';
import {
  noActions,
  runsOf,
  special,
  type Corner,
  type ForcedState,
  type Json,
  type Page,
  type Scene,
  type Source,
  type View,
} from '@/app/redesign/_board/scene';
import s from './capsule.module.css';
import { Bar, CapsuleOverlay } from './overlay';
import {
  BackButton,
  CopyButton,
  Drawer,
  GroupRow,
  InstancePicker,
  JsonView,
  LeafRow,
  MachineRow,
  ReleaseAll,
  RowReadout,
  RunRow,
  SourceControl,
} from './pages';

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={s.part}>
      <h3 className={s.partTitle}>{title}</h3>
      {children}
    </div>
  );
}

/** One part in one state, with the name of the state under it. */
function Shown({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={s.shown}>
      {children}
      <span className={s.partLabel}>{label}</span>
    </div>
  );
}

const states: readonly { label: string; force: ForcedState | undefined }[] = [
  { label: 'Rest', force: undefined },
  { label: 'Hover', force: 'hover' },
  { label: 'Pressed', force: 'active' },
  { label: 'Focus', force: 'focus' },
];

const closed: View = { open: false, page: { kind: 'machines' }, corner: 'bottom-right', collapsed: [], openEntries: [] };
const checkoutPage: Page = { kind: 'machine', machineId: 'checkout', instanceKey: 'checkout#1' };

function Pill({ scene, force }: { scene: Scene; force?: ForcedState }) {
  return <CapsuleOverlay scene={scene} view={{ ...closed, force: force && { state: force, target: 'launcher' } }} act={noActions} layout="flow" />;
}

interface ToolbarProps {
  scene: Scene;
  page: Page;
  corner?: Corner;
  force?: View['force'];
}

/** The pill row of the open panel, on a piece of the panel. */
function Toolbar({ scene, page, corner = 'bottom-right', force }: ToolbarProps) {
  return (
    <div className={cn(s.root, s.partFrame)} data-layout="flow" data-corner={corner}>
      <div className={s.partBar}>
        <Bar scene={scene} view={{ ...closed, open: true, page, corner, force }} act={noActions} />
      </div>
    </div>
  );
}

const everySource: Record<Source, boolean> = { recorded: true, fixture: true, live: true };
const noRecording: Record<Source, boolean> = { recorded: false, fixture: true, live: true };
const liveOnly: Record<Source, boolean> = { recorded: false, fixture: false, live: true };

const values: Json = {
  string: 'Linen tote',
  number: 2400,
  boolean: false,
  null: null,
  undefined: special('undefined'),
  function: special('ƒ onResult()'),
  list: [1, 2],
  empty: {},
};

const runs = runsOf(blockedEvents);
const instances = [1, 2, 3].map((ordinal) => ({ key: `toast#${ordinal}`, label: `toast · ${ordinal}` }));

export function CapsuleParts() {
  return (
    <div className={cn(s.root, s.parts)}>
      <Part title="Pill">
        <div className={s.partPage}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <Pill scene={quietScene} force={force} />
            </Shown>
          ))}
        </div>
        <div className={s.partPage}>
          <Shown label="One preview">
            <Pill scene={previewScene} />
          </Shown>
          <Shown label="One preview, hover">
            <Pill scene={previewScene} force="hover" />
          </Shown>
          <Shown label="Twelve previews">
            <Pill scene={crowdedScene} />
          </Shown>
        </div>
        <div className={s.partPage}>
          <Shown label="Undeclared state">
            <Pill scene={withMachines(quietScene, [undeclaredReducer])} />
          </Shown>
          <Shown label="No states">
            <Pill scene={withMachines(quietScene, [stateless])} />
          </Shown>
          <Shown label="No machines">
            <Pill scene={emptyScene} />
          </Shown>
        </div>
        <div className={s.partPage} data-tone="light">
          <Shown label="On a white page">
            <Pill scene={quietScene} />
          </Shown>
          <Shown label="Preview, on a white page">
            <Pill scene={previewScene} />
          </Shown>
        </div>
      </Part>

      <Part title="Toolbar">
        <Shown label="A machine page">
          <Toolbar scene={quietScene} page={checkoutPage} />
        </Shown>
        <Shown label="The machine list shows, so the seal is selected">
          <Toolbar scene={quietScene} page={{ kind: 'machines' }} />
        </Shown>
        <Shown label="One preview. The pointer is on the seal">
          <Toolbar scene={previewScene} page={checkoutPage} force={{ state: 'hover', target: 'launcher' }} />
        </Shown>
        <Shown label="Twelve previews, and Settings is selected">
          <Toolbar scene={crowdedScene} page={{ kind: 'settings' }} />
        </Shown>
        <Shown label="In a left corner">
          <Toolbar scene={previewScene} page={checkoutPage} corner="bottom-left" />
        </Shown>
        <Shown label="Focus on the seal and the name">
          <Toolbar scene={quietScene} page={checkoutPage} force={{ state: 'focus', target: 'launcher' }} />
        </Shown>
      </Part>

      <Part title="Icon button">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <BackButton force={force} />
            </Shown>
          ))}
          <Shown label="Selected">
            <button type="button" className={s.iconButton} data-selected aria-label="Settings">
              <GearIcon />
            </button>
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="Copy context">
            <CopyButton action="context" />
          </Shown>
          <Shown label="Copy JSON">
            <CopyButton action="json" />
          </Shown>
          <Shown label="Copied">
            <CopyButton action="context" status="ok" />
          </Shown>
          <Shown label="Failed">
            <CopyButton action="json" status="failed" />
          </Shown>
        </div>
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={`Release, ${label.toLowerCase()}`}>
              <span className={s.partChip}>
                <EyeIcon size={14} />
                error
                <button type="button" className={s.release} data-force={force} aria-label="Release">
                  <CloseIcon size={14} />
                </button>
              </span>
            </Shown>
          ))}
        </div>
      </Part>

      <Part title="Readouts and labels">
        <div className={s.partRow}>
          <Shown label="Live">
            <RowReadout readout={{ kind: 'live', key: 'idle', more: 0 }} />
          </Shown>
          <Shown label="Three leaves">
            <RowReadout readout={{ kind: 'live', key: 'filled', more: 2 }} />
          </Shown>
          <Shown label="Undeclared">
            <RowReadout readout={{ kind: 'undeclared' }} />
          </Shown>
          <Shown label="No states">
            <RowReadout readout={{ kind: 'stateless' }} />
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="Preview">
            <RowReadout readout={{ kind: 'preview', key: 'error', more: 0 }} />
          </Shown>
          <Shown label="Two leaves">
            <RowReadout readout={{ kind: 'preview', key: 'processing', more: 1 }} />
          </Shown>
          <Shown label="Two instances">
            <RowReadout readout={{ kind: 'previews', count: 2 }} />
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="Count">
            <span className={s.count}>7</span>
          </Shown>
          <Shown label="In a preview">
            <span className={s.count} data-inverted>
              7
            </span>
          </Shown>
          <Shown label="Child">
            <span className={s.tag}>child</span>
          </Shown>
          <Shown label="Instances">
            <span className={s.instances}>3 instances</span>
          </Shown>
          <Shown label="Repeats">
            <span className={s.repeats}>×3</span>
          </Shown>
          <Shown label="From">
            <span className={s.from}>toast · 2</span>
          </Shown>
        </div>
      </Part>

      <Part title="State rows">
        <div className={s.partStack} role="tree" aria-label="State rows">
          <GroupRow name="open group" depth={0} open />
          <GroupRow name="closed group" depth={0} open={false} />
          <GroupRow name="group, hover" depth={0} open force="hover" />
          <LeafRow name="rest" depth={1} fixture />
          <LeafRow name="hover" depth={1} fixture force="hover" />
          <LeafRow name="pressed" depth={1} fixture force="active" />
          <LeafRow name="focus" depth={1} fixture force="focus" />
          <LeafRow name="live" depth={1} glyph="live" recorded fixture />
          <LeafRow name="live, under a preview" depth={1} glyph="hidden" recorded fixture />
          <LeafRow name="previewed" depth={1} glyph="requested" recorded fixture uses="fixture" />
          <LeafRow name="previewed, hover" depth={1} glyph="requested" recorded fixture uses="recorded" force="hover" />
          <LeafRow name="previewed, focus" depth={1} glyph="requested" fixture uses="fixture" force="focus" />
          <LeafRow name="shown by the preview" depth={1} glyph="filled" fixture />
          <LeafRow name="no data" depth={1} unavailable />
          <LeafRow name="read-only" depth={1} glyph="live" recorded readOnly />
        </div>
      </Part>

      <Part title="Machine rows">
        <div className={s.partStack}>
          <MachineRow name="rest" readout={{ kind: 'live', key: 'idle', more: 0 }} />
          <MachineRow name="hover" readout={{ kind: 'live', key: 'role', more: 0 }} force="hover" />
          <MachineRow name="pressed" readout={{ kind: 'live', key: 'filled', more: 2 }} force="active" />
          <MachineRow name="focus" readout={{ kind: 'live', key: 'results', more: 0 }} force="focus" />
          <MachineRow name="preview" readout={{ kind: 'preview', key: 'error', more: 0 }} />
          <MachineRow name="instances" instances={3} />
          <MachineRow name="instance-preview" instances={3} readout={{ kind: 'preview', key: 'leaving', more: 0 }} />
          <MachineRow name="child" child readout={{ kind: 'live', key: 'pristine', more: 0 }} />
          <MachineRow name="a-long-name-that-the-row-cuts-with-an-ellipsis" readout={{ kind: 'live', key: 'idle', more: 0 }} />
        </div>
        <div className={s.partStack}>
          {states.map(({ label, force }) => (
            <div key={label} className={s.partBleed}>
              <ReleaseAll count={label === 'Rest' ? 2 : 12} force={force} />
            </div>
          ))}
        </div>
      </Part>

      <Part title="Drawer rows">
        <div className={s.partDrawers}>
          <Drawer label="Context" open={false} summary={<LiveLabel />} />
          <Drawer label="Context" open={false} summary={<SourceControl selected="fixture" available={everySource} />} />
          <Drawer
            label="Context"
            open
            summary={<SourceControl selected="recorded" available={everySource} />}
            actions={
              <>
                <CopyButton action="context" />
                <CopyButton action="json" />
              </>
            }
          />
          <Drawer label="Blocked events" open={false} summary={<span className={s.count}>0</span>} />
          <Drawer
            label="Blocked events"
            open={false}
            summary={
              <span className={s.count} data-inverted>
                7
              </span>
            }
          />
          <Drawer
            label="Blocked events"
            open
            summary={
              <span className={s.count} data-inverted>
                7
              </span>
            }
            actions={
              <button type="button" className={s.textButton}>
                Clear
              </button>
            }
          />
        </div>
      </Part>

      <Part title="Context source">
        <div className={s.partRow}>
          <Shown label="Recorded">
            <SourceControl selected="recorded" available={everySource} />
          </Shown>
          <Shown label="Fixture, hover on Live">
            <SourceControl selected="fixture" available={everySource} forceOf={(source) => (source === 'live' ? 'hover' : undefined)} />
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="No recording">
            <SourceControl selected="fixture" available={noRecording} />
          </Shown>
          <Shown label="Fallback to live">
            <span className={s.drawerSummary}>
              <SourceControl selected="live" available={liveOnly} />
              <span className={s.warnMark}>
                <AlertIcon />
              </span>
            </span>
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="Focus">
            <SourceControl selected="recorded" available={everySource} forceOf={(source) => (source === 'fixture' ? 'focus' : undefined)} />
          </Shown>
          <Shown label="No preview">
            <LiveLabel />
          </Shown>
        </div>
      </Part>

      <Part title="Context values">
        <JsonView value={values} />
      </Part>

      <Part title="Notes">
        <p className={s.note} data-tone="warn">
          <AlertIcon />
          <span>
            <code>success</code> has no data to preview. Visit it in the app, or add it to <code>defineFixtures()</code>.
          </span>
        </p>
        <p className={s.note}>
          <LockIcon />
          <span>
            Read-only. This is a child of <code>checkout · 1</code>.
          </span>
        </p>
        <p className={s.hint}>Events that the UI sends during a preview show here.</p>
      </Part>

      <Part title="Instance picker">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <InstancePicker instances={instances} selected="toast#1" force={force} />
            </Shown>
          ))}
        </div>
        <div className={s.partRow}>
          <Shown label="The instance has a preview">
            <InstancePicker instances={instances} selected="toast#2" previewing />
          </Shown>
        </div>
      </Part>

      <Part title="Event rows">
        <div className={s.partStack}>
          <RunRow run={runs[0]} open={false} instance="checkout · 1" />
          <RunRow run={runs[1]} open={false} from="toast · 2" instance="toast · 2" force="hover" />
          <RunRow run={runs[4]} open={false} instance="checkout · 1" force="focus" />
          <RunRow run={runs[3]} open instance="checkout · 1" />
        </div>
      </Part>

      <Part title="Buttons, keys and tooltips">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.textButton} data-force={force}>
                Clear
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.partRow}>
          {states.slice(0, 3).map(({ label, force }) => (
            <Shown key={label} label={`Child, ${label.toLowerCase()}`}>
              <button type="button" className={s.childChip} data-force={force}>
                {checkout.id} · 1
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.partRow}>
          {['⌥S', '↑', '↓', '⌘↑', 'Enter', 'Esc', '['].map((key) => (
            <kbd key={key} className={s.keycap}>
              {key}
            </kbd>
          ))}
        </div>
        <div className={s.partRow}>
          <span className={cn(s.tip, s.partTip)}>
            Kotick
            <kbd>⌥S</kbd>
          </span>
          <span className={cn(s.tip, s.partTip)}>
            Release
            <kbd>Esc</kbd>
          </span>
          <span className={cn(s.tip, s.partTip)}>Copied</span>
        </div>
        <div className={s.partRow}>
          <span className={cn(s.tip, s.partTip)}>No recording and no fixture</span>
          <span className={cn(s.tip, s.partTip)}>The live context belongs to another state</span>
        </div>
      </Part>
    </div>
  );
}

function LiveLabel() {
  return (
    <span className={s.liveLabel}>
      <span className={s.dot} />
      Live
    </span>
  );
}
