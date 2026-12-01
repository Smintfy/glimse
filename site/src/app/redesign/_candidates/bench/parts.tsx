'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';
import { CloseIcon, GearIcon } from '@/app/redesign/_board/icons';
import { blockedEvents, busyScene, previewScene, quietScene } from '@/app/redesign/_board/data';
import { findEntry, runsOf, type ForcedState } from '@/app/redesign/_board/scene';
import s from './bench.module.css';
import { CopyButton, EventDetails, EventRow, JsonLine, Sources, Tabs } from './detail';
import { MachineRow, ReleaseAll } from './machines';
import { Keycap, Launcher, PreviewStatus, Segments, StatusBar } from './overlay';
import { Hint, Note } from './shared';
import { Glyph, GroupRow, InstancePicker, LeafRow } from './states';

function Part({ title, wide = false, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn(s.part, wide && s.partWide)}>
      <h3 className={s.partTitle}>{title}</h3>
      {children}
    </div>
  );
}

/** One part in one state, with the name of the state under it. */
function Shown({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={s.part}>
      {children}
      <span className={s.partLabel}>{label}</span>
    </div>
  );
}

/** A piece of a column, as wide as the column is in the panel. */
function Column({ width, children }: { width: number; children: ReactNode }) {
  return (
    <div className={s.partColumn} style={{ width, maxWidth: '100%' }}>
      {children}
    </div>
  );
}

const states: readonly { label: string; force: ForcedState | undefined }[] = [
  { label: 'Rest', force: undefined },
  { label: 'Hover', force: 'hover' },
  { label: 'Pressed', force: 'active' },
  { label: 'Focus', force: 'focus' },
];

const values = [
  ['string', '"Linen tote"'],
  ['number', '2400'],
  ['boolean', 'false'],
  ['null', 'null'],
  ['undefined', 'undefined'],
  ['special', 'ƒ onResult()'],
  ['summary', 'Array(2)'],
] as const;

const everySource = { recorded: true, fixture: true, live: true };
const [, , updateCard, retries] = runsOf(blockedEvents);
const checkout = findEntry(quietScene, 'checkout#1');

export function BenchParts() {
  return (
    <div className={cn(s.root, s.parts)}>
      <Part title="Launcher">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <Launcher count={0} force={force} />
            </Shown>
          ))}
          <Shown label="Preview">
            <Launcher count={1} />
          </Shown>
          <Shown label="Twelve">
            <Launcher count={12} />
          </Shown>
        </div>
      </Part>

      <Part title="Icon button">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.iconButton} aria-label="Close" data-force={force}>
                <CloseIcon />
              </button>
            </Shown>
          ))}
          <Shown label="Selected">
            <button type="button" className={s.iconButton} aria-label="Settings" aria-pressed="true">
              <GearIcon />
            </button>
          </Shown>
        </div>
      </Part>

      <Part title="Text button">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.textButton} data-force={force}>
                clear
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.textButton} data-tone="amber" data-force={force}>
                release
              </button>
            </Shown>
          ))}
        </div>
      </Part>

      <Part title="Copy buttons">
        <div className={s.partRow}>
          <Shown label="Rest">
            <CopyButton action="context" />
          </Shown>
          <Shown label="Hover">
            <CopyButton action="json" force="hover" />
          </Shown>
          <Shown label="Focus">
            <CopyButton action="context" force="focus" />
          </Shown>
          <Shown label="Copied">
            <CopyButton action="context" status="ok" />
          </Shown>
          <Shown label="Failed">
            <CopyButton action="json" status="failed" />
          </Shown>
        </div>
      </Part>

      <Part title="Tabs of the detail column">
        <Shown label="Context selected, no event">
          <Tabs pane="context" events={0} previewing={false} />
        </Shown>
        <Shown label="Events selected, during a preview">
          <Tabs pane="events" events={7} previewing />
        </Shown>
        <Shown label="After the release">
          <Tabs pane="context" events={7} previewing={false} />
        </Shown>
        <Shown label="No machine selected">
          <Tabs pane="context" off events={0} previewing={false} />
        </Shown>
      </Part>

      <Part title="Segments of the narrow layout">
        <Shown label="A machine is open">
          <Segments selected="states" machine events={3} previewing />
        </Shown>
        <Shown label="No machine is open">
          <Segments selected="machines" machine={false} events={0} previewing={false} />
        </Shown>
      </Part>

      <Part title="Context source">
        <Shown label="A recording and a fixture">
          <Sources selected="recorded" available={everySource} />
        </Shown>
        <Shown label="No recording">
          <Sources selected="fixture" available={{ ...everySource, recorded: false }} />
        </Shown>
        <Shown label="Fallback to the live context">
          <Sources selected="live" available={{ recorded: false, fixture: false, live: true }} />
        </Shown>
        <Shown label="No preview">
          <span className={s.liveLabel} style={{ marginLeft: 0 }}>
            live
          </span>
        </Shown>
      </Part>

      <Part title="Glyphs and marks">
        <div className={s.partRow}>
          {(['live', 'live-hidden', 'requested', 'filled'] as const).map((kind) => (
            <Shown key={kind} label={{ live: 'Live', 'live-hidden': 'Live, hidden', requested: 'Previewed', filled: 'Filled' }[kind]}>
              <span className={s.slot}>
                <Glyph kind={kind} />
              </span>
            </Shown>
          ))}
        </div>
        <div className={s.partRow}>
          <Shown label="Recorded">
            <span className={s.mark}>rec</span>
          </Shown>
          <Shown label="Fixture">
            <span className={s.mark}>fix</span>
          </Shown>
          <Shown label="In use">
            <span className={s.mark} data-used>
              fix
            </span>
          </Shown>
          <Shown label="Instances">
            <span className={s.dim}>×3</span>
          </Shown>
          <Shown label="Child">
            <span className={s.dim}>child</span>
          </Shown>
          <Shown label="From">
            <span className={s.from}>toast · 2</span>
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="One preview">
            <PreviewStatus count={1} />
          </Shown>
          <Shown label="Twelve">
            <PreviewStatus count={12} />
          </Shown>
        </div>
      </Part>

      <Part title="Machine rows">
        <Column width={176}>
          <MachineRow id="rest" instances={1} child={false} previewing={false} selected={false} />
          <MachineRow id="hover" instances={1} child={false} previewing={false} selected={false} force="hover" />
          <MachineRow id="pressed" instances={1} child={false} previewing={false} selected={false} force="active" />
          <MachineRow id="focus" instances={1} child={false} previewing={false} selected={false} force="focus" />
          <MachineRow id="selected" instances={1} child={false} previewing={false} selected />
          <MachineRow id="previewed" instances={1} child={false} previewing selected={false} />
          <MachineRow id="both" instances={1} child={false} previewing selected />
          <MachineRow id="instances" instances={3} child={false} previewing={false} selected={false} />
          <MachineRow id="card-form" instances={1} child previewing={false} selected={false} />
          <MachineRow id="a-name-that-is-too-long" instances={1} child={false} previewing={false} selected={false} />
          <ReleaseAll count={2} />
        </Column>
      </Part>

      <Part title="State rows">
        <Column width={232}>
          <GroupRow name="open group" depth={0} open />
          <LeafRow name="rest" depth={1} fixture />
          <LeafRow name="hover" depth={1} fixture force="hover" />
          <LeafRow name="pressed" depth={1} fixture force="active" />
          <LeafRow name="focus" depth={1} fixture force="focus" />
          <LeafRow name="live" depth={1} glyph="live" recorded fixture />
          <LeafRow name="live, hidden" depth={1} glyph="live-hidden" recorded fixture />
          <LeafRow name="previewed" depth={1} glyph="requested" recorded fixture uses="fixture" />
          <LeafRow name="previewed, hover" depth={1} glyph="requested" recorded uses="recorded" force="hover" />
          <LeafRow name="filled" depth={1} glyph="filled" fixture />
          <LeafRow name="no data" depth={1} off="no-data" />
          <GroupRow name="closed group" depth={0} open={false} />
          <GroupRow name="closed" depth={0} open={false} held={{ name: 'standard', glyph: 'live' }} />
          <GroupRow name="closed" depth={0} open={false} held={{ name: 'error', glyph: 'requested' }} />
        </Column>
      </Part>

      <Part title="Context values">
        <div style={{ margin: '0 -9px' }}>
          {values.map(([type, text]) => (
            <JsonLine key={type} name={type} type={type} text={text} depth={0} />
          ))}
        </div>
      </Part>

      <Part title="Instance picker">
        <Shown label="Live">
          <div style={{ width: 232, margin: '-4px -4px 0' }}>
            <InstancePicker instances={[{ key: '1', label: 'toast · 1' }]} selected="1" previewing={false} />
          </div>
        </Shown>
        <Shown label="Previewed, hover">
          <div style={{ width: 232, margin: '-4px -4px 0' }}>
            <InstancePicker instances={[{ key: '2', label: 'toast · 2' }]} selected="2" previewing force="hover" />
          </div>
        </Shown>
      </Part>

      <Part title="Event rows" wide>
        <Column width={310}>
          <EventRow type="PAY" count={1} payload="" time="14:02:11" open={false} />
          <EventRow type="SET_QTY" count={1} payload={'{ id: "sku_1", qty: 3 }'} time="14:02:38" open={false} force="hover" />
          <EventRow type="DISMISS" count={1} payload={'{ id: "toast_18" }'} from="toast · 2" time="14:02:31" open={false} />
          <EventRow type="RETRY" count={3} payload="" time="14:02:17" open />
          <EventDetails run={retries} instance="checkout · 1" />
          <EventRow type="UPDATE_CARD" count={1} payload={updateCard.payload} time="14:02:24" open />
          <EventDetails run={updateCard} instance="checkout · 1" />
        </Column>
      </Part>

      <Part title="Status bar" wide>
        <Shown label="Live">
          <div className={s.partBar} style={{ width: 480 }}>
            <StatusBar scene={quietScene} entry={checkout} />
          </div>
        </Shown>
        <Shown label="Preview">
          <div className={s.partBar} style={{ width: 480 }}>
            <StatusBar scene={previewScene} entry={checkout} />
          </div>
        </Shown>
        <Shown label="Preview, the pointer on the release">
          <div className={s.partBar} style={{ width: 480 }}>
            <StatusBar scene={previewScene} entry={checkout} force="hover" />
          </div>
        </Shown>
        <Shown label="No machine selected">
          <div className={s.partBar} style={{ width: 480 }}>
            <StatusBar scene={busyScene} entry={undefined} />
          </div>
        </Shown>
      </Part>

      <Part title="Notes">
        <div style={{ width: 232, margin: '0 -4px' }}>
          <Note tone="warn">
            <code>success</code> has no data to preview.
          </Note>
          <Note tone="lock">
            Read-only. A child of <code>checkout · 1</code>.
          </Note>
        </div>
        <div style={{ width: 310, maxWidth: '100%', margin: '0 -4px' }}>
          <Note tone="warn">No recording or fixture for this state, so the preview uses the live context.</Note>
        </div>
        <div style={{ width: 232 }}>
          <Hint title="Select a machine">Its states show here.</Hint>
        </div>
      </Part>

      <Part title="Keys and tooltips">
        <div className={s.partRow}>
          {['⌥S', '↑', '↓', 'Enter', 'Esc'].map((key) => (
            <Keycap key={key} label={key} />
          ))}
        </div>
        <div className={s.partRow}>
          <span className={cn(s.tip, s.partTip)}>
            Close
            <kbd>⌥S</kbd>
          </span>
          <span className={cn(s.tip, s.partTip)}>No fixture for this state</span>
        </div>
      </Part>
    </div>
  );
}
