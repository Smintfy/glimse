'use client';

import { cn } from 'cn';
import { useId, type ReactNode } from 'react';
import { blockedEvents } from '@/app/redesign/_board/data';
import { AlertIcon, CloseIcon } from '@/app/redesign/_board/icons';
import { runsOf, special, type ForcedState, type Json, type Source } from '@/app/redesign/_board/scene';
import { CopyButton, JsonView, Segments } from './context-tab';
import { RunRow } from './events-tab';
import { InstanceChip } from './header';
import { Glyph, Mark, Note } from './kit';
import { LauncherButton } from './launcher';
import { MachineRow } from './machine-list';
import { StatusLine, TabBar } from './machine-page';
import { Keys } from './settings-page';
import s from './slate.module.css';
import { GroupRow, LeafRow, Legend } from './states-tab';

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

/** A part that is as wide as the panel, such as a row or the status line, with a line around it. */
function Strip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={s.shown} data-wide>
      <div className={s.partFrame}>{children}</div>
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

/** A native select has no pressed look of its own. */
const pickerStates = states.flatMap((state) => (state.force === 'active' ? [] : [state]));

const everySource: Record<Source, boolean> = { recorded: true, fixture: true, live: true };

const values: Json = {
  string: 'Linen tote',
  number: 2400,
  boolean: false,
  null: null,
  undefined: special('undefined'),
  special: special('ƒ onResult()'),
  empty: [],
  branch: { nested: { deep: { cvc: '123' } } },
};

// Newest first: an event of a different instance, an event with a payload, and a run of three.
const [dismiss, updateCard, retries] = runsOf(blockedEvents.slice(0, 6));

function Parts({ theme }: { theme: 'light' | 'dark' }) {
  const tabsId = useId();

  return (
    <div className={cn(s.root, s.parts)} data-theme={theme}>
      <h2 className={s.partsTheme}>{theme === 'light' ? 'Light, on a light page' : 'Dark, on a dark page'}</h2>

      <Part title="Launcher">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <LauncherButton name="Kotick" label={undefined} force={force} />
            </Shown>
          ))}
          <Shown label="Panel open">
            <LauncherButton name="Kotick" label={undefined} open />
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="One preview">
            <LauncherButton name="Kotick" label="error" />
          </Shown>
          <Shown label="Hover">
            <LauncherButton name="Kotick" label="error" force="hover" />
          </Shown>
          <Shown label="Two states">
            <LauncherButton name="Kotick" label="processing +1" />
          </Shown>
          <Shown label="Twelve previews">
            <LauncherButton name="Kotick" label="12 previews" />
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
          <Shown label="Copy failed">
            <button type="button" className={s.iconButton} aria-label="Copy JSON" data-status="failed">
              <AlertIcon />
            </button>
          </Shown>
        </div>
      </Part>

      <Part title="Text button">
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
          {states.map(({ label, force }) => (
            <Shown key={label} label={`Preview, ${label.toLowerCase()}`}>
              <button type="button" className={s.textButton} data-tone="accent" data-force={force}>
                Release
              </button>
            </Shown>
          ))}
          <Shown label="With a count">
            <button type="button" className={s.textButton} data-tone="accent">
              Release all
              <span className={s.count} data-size="small" data-tone="accent">
                2
              </span>
            </button>
          </Shown>
        </div>
      </Part>

      <Part title="Tabs">
        <Strip label="States is selected. No blocked event">
          <TabBar tab="states" baseId={`${tabsId}-a`} events={0} blocking={false} />
        </Strip>
        <Strip label="Hover on Context. Events from a preview that has ended">
          <TabBar tab="states" baseId={`${tabsId}-b`} events={7} blocking={false} force={{ tab: 'context', state: 'hover' }} />
        </Strip>
        <Strip label="Events is selected, with the focus. A preview is on">
          <TabBar tab="events" baseId={`${tabsId}-c`} events={7} blocking force={{ tab: 'events', state: 'focus' }} />
        </Strip>
      </Part>

      <Part title="Status line">
        <Strip label="Live, one state">
          <StatusLine status={{ mode: 'live', leaves: ['role'] }} />
        </Strip>
        <Strip label="Live, three regions">
          <StatusLine status={{ mode: 'live', leaves: ['cart.filled', 'shipping.standard', 'payment.idle'] }} />
        </Strip>
        <Strip label="Preview">
          <StatusLine status={{ mode: 'preview', leaves: ['payment.error'], source: 'fixture' }} />
        </Strip>
        <Strip label="Preview, hover on Release">
          <StatusLine status={{ mode: 'preview', leaves: ['payment.error'], source: 'recorded' }} release={{ force: 'hover' }} />
        </Strip>
        <Strip label="Preview of two states. The source does not fit, so it is not shown">
          <StatusLine status={{ mode: 'preview', leaves: ['payment.processing', 'cart.empty'], source: 'fixture' }} />
        </Strip>
        <Strip label="Child machine">
          <StatusLine status={{ mode: 'read-only', parent: 'checkout · 1' }} />
        </Strip>
        <Strip label="Undeclared state">
          <StatusLine status={{ mode: 'undeclared' }} />
        </Strip>
      </Part>

      <Part title="Machine row">
        <div className={s.partStack}>
          <MachineRow name="rest" instances={1} child={false} shows={{ kind: 'live', key: 'role', more: 0 }} />
          <MachineRow name="hover" instances={1} child={false} shows={{ kind: 'live', key: 'filled', more: 2 }} force="hover" />
          <MachineRow name="pressed" instances={1} child={false} shows={{ kind: 'live', key: 'idle', more: 0 }} force="active" />
          <MachineRow name="focus" instances={1} child={false} shows={{ kind: 'live', key: 'idle', more: 0 }} force="focus" />
          <MachineRow name="previewed" instances={1} child={false} shows={{ kind: 'preview', key: 'error', more: 2 }} />
          <MachineRow name="instances" instances={3} child={false} shows={{ kind: 'instances', count: 3 }} />
          <MachineRow name="one-is-previewed" instances={3} child={false} shows={{ kind: 'previews', count: 1 }} />
          <MachineRow name="child-machine" instances={1} child shows={{ kind: 'live', key: 'pristine', more: 0 }} />
          <MachineRow name="a-long-name-that-the-row-cuts-with-an-ellipsis" instances={1} child={false} shows={{ kind: 'live', key: 'idle', more: 0 }} />
          <MachineRow name="undeclared-state" instances={1} child={false} shows={{ kind: 'undeclared' }} />
          <MachineRow name="no-states" instances={1} child={false} shows={{ kind: 'none' }} />
        </div>
      </Part>

      <Part title="State rows">
        <ul className={s.partStack}>
          <li>
            <GroupRow name="open group" depth={0} open />
          </li>
          <li>
            <GroupRow name="closed group" depth={0} open={false} />
          </li>
          <li>
            <GroupRow name="group, hover" depth={0} open force="hover" />
          </li>
          <LeafRow name="rest" depth={1} fixture />
          <LeafRow name="hover" depth={1} fixture force="hover" />
          <LeafRow name="pressed" depth={1} fixture force="active" />
          <LeafRow name="focus" depth={1} fixture force="focus" />
          <LeafRow name="live" depth={1} glyph="live" recorded fixture />
          <LeafRow name="live, under a preview" depth={1} glyph="live-hidden" recorded fixture />
          <LeafRow name="previewed" depth={1} glyph="requested" recorded fixture uses="fixture" />
          <LeafRow name="previewed, hover" depth={1} glyph="requested" recorded uses="recorded" force="hover" />
          <LeafRow name="filled by the preview" depth={1} glyph="filled" fixture />
          <LeafRow name="no data" depth={1} unavailable />
          <LeafRow name="child machine, live" depth={1} glyph="live" recorded readOnly />
          <LeafRow name="child machine" depth={1} readOnly />
        </ul>
      </Part>

      <Part title="Marks and glyphs">
        <div className={s.partRow}>
          <Shown label="Live">
            <span className={s.slot}>
              <Glyph kind="live" />
            </span>
          </Shown>
          <Shown label="Live, hidden">
            <span className={s.slot}>
              <Glyph kind="live-hidden" />
            </span>
          </Shown>
          <Shown label="Previewed">
            <span className={s.slot}>
              <Glyph kind="requested" />
            </span>
          </Shown>
          <Shown label="Filled">
            <span className={s.slot}>
              <Glyph kind="filled" />
            </span>
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="Recorded">
            <span className={s.slot}>
              <Mark kind="recorded" />
            </span>
          </Shown>
          <Shown label="Fixture">
            <span className={s.slot}>
              <Mark kind="fixture" />
            </span>
          </Shown>
          <Shown label="Recorded, in use">
            <span className={s.slot}>
              <Mark kind="recorded" used />
            </span>
          </Shown>
          <Shown label="Fixture, in use">
            <span className={s.slot}>
              <Mark kind="fixture" used />
            </span>
          </Shown>
        </div>
        <Strip label="Legend, at the end of the tree">
          <Legend />
        </Strip>
      </Part>

      <Part title="Labels">
        <div className={s.partRow}>
          <Shown label="Count">
            <span className={s.count}>7</span>
          </Shown>
          <Shown label="Events">
            <span className={s.count} data-size="small">
              7
            </span>
          </Shown>
          <Shown label="Events, preview">
            <span className={s.count} data-size="small" data-tone="accent">
              7
            </span>
          </Shown>
          <Shown label="Instances">
            <span className={s.times}>×3</span>
          </Shown>
          <Shown label="Child">
            <span className={s.tag}>child</span>
          </Shown>
          <Shown label="Repeats">
            <span className={s.repeats}>×3</span>
          </Shown>
          <Shown label="From">
            <span className={s.from}>toast · 2</span>
          </Shown>
        </div>
      </Part>

      <Part title="Instance">
        <div className={s.partRow}>
          {pickerStates.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <InstanceChip name="2" previewing={false} force={force}>
                <select aria-label="Instance" defaultValue="2">
                  <option value="1">toast · 1</option>
                  <option value="2">toast · 2</option>
                </select>
              </InstanceChip>
            </Shown>
          ))}
          <Shown label="Previewed">
            <InstanceChip name="2" previewing>
              <select aria-label="Instance" defaultValue="2">
                <option value="1">toast · 1</option>
                <option value="2">toast · 2 (preview)</option>
              </select>
            </InstanceChip>
          </Shown>
          <Shown label="Label from the app">
            <InstanceChip name="Header search · 1" previewing={false} />
          </Shown>
        </div>
      </Part>

      <Part title="Context source">
        <div className={s.partRow}>
          <Shown label="Recorded is selected">
            <Segments selected="recorded" available={everySource} />
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="No recording. Hover on Live">
            <Segments selected="fixture" available={{ ...everySource, recorded: false }} force={{ source: 'live', state: 'hover' }} />
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="Focus on Live">
            <Segments selected="live" available={{ ...everySource, recorded: false }} force={{ source: 'live', state: 'focus' }} />
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="No preview">
            <span className={s.liveLabel}>
              <span className={s.slot}>
                <Glyph kind="live" />
              </span>
              Live context
            </span>
          </Shown>
        </div>
      </Part>

      <Part title="Context values">
        <Strip label="Each kind of value, with an open and a closed branch">
          <JsonView value={values} />
        </Strip>
      </Part>

      <Part title="Notes">
        <div className={s.partNotes}>
          <Note tone="warn" icon={<AlertIcon />}>
            <code>success</code> has no data to preview. Visit it in the app, or add it to <code>defineFixtures()</code>.
          </Note>
          <Note tone="warn" icon={<AlertIcon />}>
            No recording or fixture for this state, so the preview uses the live context.
          </Note>
          <p className={s.quiet}>This machine has no states to list.</p>
        </div>
      </Part>

      <Part title="Event rows">
        <ol className={s.partStack}>
          <RunRow run={updateCard} open={false} instance="checkout · 1" foreign={false} />
          <RunRow run={updateCard} open={false} instance="checkout · 1" foreign={false} force="hover" />
          <RunRow run={dismiss} open={false} instance="toast · 2" foreign force="focus" />
          <RunRow run={retries} open instance="checkout · 1" foreign={false} />
        </ol>
      </Part>

      <Part title="Keys and tooltips">
        <div className={s.partRow}>
          <Keys keys={['⌥S', '↑', '↓', '⌘↑', 'Enter', 'Esc', '[', ']']} />
        </div>
        <div className={s.partRow}>
          <span className={cn(s.tip, s.partTip)}>
            Close
            <kbd>⌥S</kbd>
          </span>
          <span className={cn(s.tip, s.partTip)}>
            Release this preview
            <kbd>Esc</kbd>
          </span>
          <span className={cn(s.tip, s.partTip)}>No fixture for this state</span>
          <span className={cn(s.tip, s.partTip)} data-tone="danger">
            Copy failed
          </span>
        </div>
        <div className={s.partRow}>
          <span className={cn(s.tip, s.partTip)}>No data to preview. Visit this state, or add a fixture.</span>
        </div>
        <div className={s.partRow}>
          <Shown label="Scroll thumb">
            <span className={s.scrollThumb} data-static />
          </Shown>
        </div>
      </Part>
    </div>
  );
}

/** The parts in each theme, because the panel follows the color scheme of the page. */
export function SlateParts() {
  return (
    <div className={s.partsThemes}>
      <Parts theme="light" />
      <Parts theme="dark" />
    </div>
  );
}
