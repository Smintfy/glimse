'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';
import {
  AlertIcon,
  BackIcon,
  BoltIcon,
  BracesIcon,
  CheckIcon,
  ChevronIcon,
  ChildIcon,
  CopyIcon,
  ForwardIcon,
  KeyboardIcon,
  LockIcon,
  PickerIcon,
  ReleaseIcon,
  SealIcon,
} from '@/app/redesign/_board/icons';
import type { ForcedState } from '@/app/redesign/_board/scene';
import { Face, ShowingGlyph } from './face';
import { CopyJsonIcon } from './icons';
import type { Showing } from './model';
import s from './remote.module.css';

function Piece({ title, wide = false, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={s.piece} data-wide={wide || undefined}>
      <h3 className={s.pieceTitle}>{title}</h3>
      {children}
    </div>
  );
}

/** One part in one state, with the name of the state under it. */
function Shown({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={s.piece}>
      {children}
      <span className={s.pieceLabel}>{label}</span>
    </div>
  );
}

const states: readonly { label: string; force: ForcedState | undefined }[] = [
  { label: 'Rest', force: undefined },
  { label: 'Hover', force: 'hover' },
  { label: 'Pressed', force: 'active' },
  { label: 'Focus', force: 'focus' },
];

function Tile({ force, count = 0 }: { force?: ForcedState; count?: number }) {
  return (
    <span className={cn(s.dock, s.pieceTile)}>
      <span className={s.surface} data-previewing={count > 0 || undefined} />
      <button type="button" className={s.seal} data-force={force} aria-label="Kotick">
        <SealIcon size={18} />
        {count > 0 && <span className={s.count}>{count}</span>}
      </button>
    </span>
  );
}

/** The seal of an open bar, where it closes the bar. */
function Seal({ force }: { force?: ForcedState }) {
  return (
    <span className={cn(s.dock, s.pieceSeal)} data-open>
      <button type="button" className={s.seal} data-force={force} aria-label="Close Kotick">
        <SealIcon size={18} />
      </button>
    </span>
  );
}

const live: Showing = { mode: 'live', leaf: 'payment.idle', text: 'idle', more: 0 };
const regions: Showing = { mode: 'live', leaf: 'cart.filled', text: 'filled', more: 2 };
const preview: Showing = { mode: 'preview', leaf: 'payment.error', text: 'error', more: 0 };
const two: Showing = { mode: 'preview', leaf: 'payment.processing', text: 'processing', more: 1 };
const undeclared: Showing = { mode: 'undeclared', leaf: undefined, text: 'Undeclared', more: 0 };
const nothing: Showing = { mode: 'none', leaf: undefined, text: 'No state', more: 0 };

interface StepperProps {
  showing: Showing;
  force?: ForcedState;
  open?: boolean;
  off?: boolean;
}

function Stepper({ showing, force, open = false, off = false }: StepperProps) {
  return (
    <div className={s.stepper}>
      <button type="button" className={s.tool} aria-label="Previous state" aria-disabled={off || undefined}>
        <BackIcon />
      </button>
      <button
        type="button"
        className={s.stateButton}
        data-mode={showing.mode}
        data-force={force}
        aria-expanded={open}
        aria-disabled={showing.mode === 'none' || undefined}
      >
        <span className={s.ticker}>
          <span className={s.tick}>
            <Face showing={showing} />
          </span>
        </span>
      </button>
      <button type="button" className={s.tool} aria-label="Next state" aria-disabled={off || undefined}>
        <ForwardIcon />
      </button>
    </div>
  );
}

function MachineButton({ name, plain = false, force, open = false }: { name: string; plain?: boolean; force?: ForcedState; open?: boolean }) {
  return (
    <button type="button" className={s.machine} data-force={force} aria-expanded={open}>
      <span className={s.machineName} data-plain={plain || undefined}>
        {name}
      </span>
      <PickerIcon />
    </button>
  );
}

interface LeafProps {
  name: string;
  glyph?: 'live' | 'live-hidden' | 'requested' | 'filled';
  force?: ForcedState;
  marks?: readonly ('rec' | 'fix')[];
  used?: 'rec' | 'fix';
  unavailable?: boolean;
}

function Leaf({ name, glyph, force, marks = ['fix'], used, unavailable = false }: LeafProps) {
  return (
    <button
      type="button"
      className={cn(s.node, s.leaf)}
      style={{ '--depth': 1 }}
      data-requested={glyph === 'requested' || undefined}
      data-filled={glyph === 'filled' || undefined}
      data-unavailable={unavailable || undefined}
      aria-disabled={unavailable || undefined}
      data-force={force}
    >
      <span className={s.slot}>
        <span className={s.glyph} data-kind={glyph} />
      </span>
      <span className={s.key}>{name}</span>
      <span className={s.marks}>
        {marks.map((mark) => (
          <span key={mark} className={s.mark} data-kind={mark === 'rec' ? 'recorded' : 'fixture'} data-used={used === mark || undefined}>
            {mark}
          </span>
        ))}
      </span>
    </button>
  );
}

function Group({ name, open }: { name: string; open: boolean }) {
  return (
    <button type="button" className={cn(s.node, s.group)} style={{ '--depth': 0 }} aria-expanded={open}>
      <span className={s.slot}>
        <ChevronIcon size={12} />
      </span>
      <span className={s.key}>{name}</span>
    </button>
  );
}

interface RowProps {
  name: string;
  showing: Showing;
  force?: ForcedState;
  picked?: boolean;
  times?: number;
  child?: boolean;
}

function Row({ name, showing, force, picked, times, child = false }: RowProps) {
  return (
    <button type="button" className={s.machineRow} data-force={force}>
      <span className={s.rowName}>{name}</span>
      {times !== undefined && <span className={s.times}>×{times}</span>}
      {child && <span className={s.tag}>child</span>}
      <span className={s.spacer} />
      <span className={s.showing} data-mode={showing.mode}>
        <ShowingGlyph mode={showing.mode} />
        <span>
          {showing.text}
          {showing.more > 0 && ` +${showing.more}`}
        </span>
      </span>
      {picked !== undefined && <span className={s.check}>{picked && <CheckIcon />}</span>}
    </button>
  );
}

function Segments({ selected, off }: { selected: number; off?: number }) {
  return (
    <div className={s.segments} data-index={selected}>
      {['Recorded', 'Fixture', 'Live'].map((label, index) => (
        <span key={label} className={s.segment}>
          <button type="button" aria-checked={index === selected} aria-disabled={index === off || undefined}>
            {label}
          </button>
        </span>
      ))}
    </div>
  );
}

const values = [
  ['string', '"Linen tote"'],
  ['number', '2400'],
  ['boolean', 'false'],
  ['null', 'null'],
  ['undefined', 'undefined'],
  ['special', 'ƒ onResult()'],
  ['summary', 'Array(2)'],
] as const;

export function RemoteParts() {
  return (
    <div className={cn(s.root, s.sheet)}>
      <Piece title="Tile">
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <Tile force={force} />
            </Shown>
          ))}
        </div>
        <div className={s.pieceRow}>
          <Shown label="Preview">
            <Tile count={1} />
          </Shown>
          <Shown label="Twelve">
            <Tile count={12} />
          </Shown>
        </div>
      </Piece>

      <Piece title="Tool">
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.tool} data-force={force} aria-label="Shortcuts">
                <KeyboardIcon />
              </button>
            </Shown>
          ))}
          <Shown label="Open">
            <button type="button" className={s.tool} aria-expanded="true" aria-label="Context">
              <BracesIcon />
            </button>
          </Shown>
          <Shown label="Off">
            <button type="button" className={s.tool} aria-disabled="true" aria-label="Context">
              <BracesIcon />
            </button>
          </Shown>
        </div>
        <div className={s.pieceRow}>
          <Shown label="Count">
            <button type="button" className={s.tool} aria-label="Blocked events, 7">
              <BoltIcon />
              <span className={s.badge}>7</span>
            </button>
          </Shown>
          <Shown label="Hover">
            <button type="button" className={s.tool} data-force="hover" aria-label="Blocked events, 7">
              <BoltIcon />
              <span className={s.badge}>7</span>
            </button>
          </Shown>
          <Shown label="Open">
            <button type="button" className={s.tool} aria-expanded="true" aria-label="Blocked events, 7">
              <BoltIcon />
              <span className={s.badge}>7</span>
            </button>
          </Shown>
          <Shown label="Many">
            <button type="button" className={s.tool} aria-label="Blocked events, 128">
              <BoltIcon />
              <span className={s.badge}>99+</span>
            </button>
          </Shown>
        </div>
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={`Seal, ${label.toLowerCase()}`}>
              <Seal force={force} />
            </Shown>
          ))}
        </div>
      </Piece>

      <Piece title="Release">
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.release} style={{ opacity: 1 }} data-force={force}>
                <span className={s.releaseText}>Release</span>
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.pieceRow}>
          <Shown label="Two previews">
            <button type="button" className={s.release} style={{ opacity: 1 }}>
              <span className={s.releaseText}>Release</span>
              <span className={s.pill}>2</span>
            </button>
          </Shown>
          <Shown label="In a narrow bar">
            <button type="button" className={s.release} style={{ opacity: 1 }} data-narrow aria-label="Release">
              <ReleaseIcon />
            </button>
          </Shown>
        </div>
      </Piece>

      <Piece title="Keys and tooltips">
        <div className={s.pieceRow}>
          {['⌥S', '←', '→', '↑', '↓', 'Enter', 'Esc'].map((key) => (
            <kbd key={key} className={s.keycap}>
              {key}
            </kbd>
          ))}
        </div>
        <div className={s.pieceRow}>
          <span className={cn(s.tip, s.pieceTip)}>
            Close
            <kbd>⌥S</kbd>
          </span>
          <span className={cn(s.tip, s.pieceTip)}>
            Next state
            <kbd>→</kbd>
          </span>
          <span className={cn(s.tip, s.pieceTip)}>No fixture for this state</span>
          <span className={cn(s.tip, s.pieceTip)} data-tone="danger">
            Copy failed
          </span>
        </div>
      </Piece>

      <Piece title="Stepper" wide>
        <div className={s.pieceRow}>
          <Shown label="Live">
            <Stepper showing={live} />
          </Shown>
          <Shown label="Live in three regions">
            <Stepper showing={regions} />
          </Shown>
          <Shown label="Preview">
            <Stepper showing={preview} />
          </Shown>
          <Shown label="Preview of two states">
            <Stepper showing={two} />
          </Shown>
        </div>
        <div className={s.pieceRow}>
          <Shown label="Live, hover">
            <Stepper showing={live} force="hover" />
          </Shown>
          <Shown label="Live, pressed">
            <Stepper showing={live} force="active" />
          </Shown>
          <Shown label="Live, focus">
            <Stepper showing={live} force="focus" />
          </Shown>
          <Shown label="Live, states open">
            <Stepper showing={live} open />
          </Shown>
        </div>
        <div className={s.pieceRow}>
          <Shown label="Preview, hover">
            <Stepper showing={preview} force="hover" />
          </Shown>
          <Shown label="Preview, pressed">
            <Stepper showing={preview} force="active" />
          </Shown>
          <Shown label="Preview, focus">
            <Stepper showing={preview} force="focus" />
          </Shown>
          <Shown label="Preview, states open">
            <Stepper showing={preview} open />
          </Shown>
        </div>
        <div className={s.pieceRow}>
          <Shown label="Undeclared state">
            <Stepper showing={undeclared} off />
          </Shown>
          <Shown label="No machine">
            <Stepper showing={nothing} off />
          </Shown>
        </div>
      </Piece>

      <Piece title="Machine button" wide>
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <MachineButton name="checkout" force={force} />
            </Shown>
          ))}
          <Shown label="Machines open">
            <MachineButton name="checkout" open />
          </Shown>
          <Shown label="Long name">
            <MachineButton name="subscription-billing-reconciliation" />
          </Shown>
          <Shown label="No machine selected">
            <MachineButton name="Select a machine" plain />
          </Shown>
          <Shown label="No machines">
            <MachineButton name="No machines" plain />
          </Shown>
        </div>
      </Piece>

      <Piece title="State rows">
        <div className={s.pieceStack}>
          <Group name="open group" open />
          <Group name="closed group" open={false} />
          <Leaf name="rest" />
          <Leaf name="hover" force="hover" />
          <Leaf name="pressed" force="active" />
          <Leaf name="focus" force="focus" />
          <Leaf name="live" glyph="live" marks={['rec', 'fix']} />
          <Leaf name="live, under a preview" glyph="live-hidden" marks={['rec', 'fix']} />
          <Leaf name="previewed" glyph="requested" marks={['rec', 'fix']} used="fix" />
          <Leaf name="previewed, hover" glyph="requested" marks={['rec', 'fix']} used="rec" force="hover" />
          <Leaf name="filled" glyph="filled" />
          <Leaf name="no data" marks={[]} unavailable />
        </div>
      </Piece>

      <Piece title="Machine rows">
        <div className={s.pieceStack}>
          <Row name="rest" showing={live} />
          <Row name="hover" showing={live} force="hover" />
          <Row name="pressed" showing={live} force="active" />
          <Row name="focus" showing={live} force="focus" />
          <Row name="three-regions" showing={regions} />
          <Row name="previewed" showing={preview} times={3} />
          <Row name="child-machine" showing={live} child />
          <Row name="shown-in-the-bar" showing={preview} picked />
          <Row name="not-shown" showing={live} picked={false} />
          <Row name="subscription-billing-reconciliation" showing={live} />
          <Row name="undeclared" showing={undeclared} />
          <Row name="no-states" showing={{ ...nothing, text: 'No states' }} />
        </div>
      </Piece>

      <div className={s.pieceColumn}>
        <Piece title="Event rows">
          <div className={s.pieceStack}>
            <EventRow type="PAY" open={false} />
            <EventRow type="RETRY" open={false} repeats={3} force="hover" />
            <EventRow type="UPDATE_CARD" open payload='{ field: "number", value: "4242" }' />
            <EventRow type="DISMISS" open={false} payload='{ id: "toast_18" }' from="toast · 2" />
          </div>
        </Piece>

        <Piece title="Notes">
          <div className={s.pieceStack}>
            <p className={s.note} data-tone="warn">
              <AlertIcon />
              <span>
                <code>success</code> has no data to preview.
              </span>
            </p>
            <p className={s.note} data-tone="warn">
              <AlertIcon />
              <span>No recording or fixture for this state, so the preview uses the live context.</span>
            </p>
            <p className={s.note}>
              <LockIcon />
              <span>
                Read-only. This is a child of <button type="button">checkout · 1</button>.
              </span>
            </p>
            <p className={s.hint}>This machine has no states to list.</p>
          </div>
        </Piece>
      </div>

      <div className={s.pieceColumn}>
        <Piece title="Context source">
          <div className={s.pieceRow}>
            <Segments selected={0} />
          </div>
          <div className={s.pieceRow}>
            <Segments selected={1} off={0} />
          </div>
          <div className={s.pieceRow}>
            <Segments selected={2} off={0} />
          </div>
        </Piece>

        <Piece title="Context values">
          <div className={cn(s.json, s.pieceWell)}>
            {values.map(([type, text]) => (
              <div key={type} className={s.jsonRow} style={{ '--depth': 0 }}>
                <span className={s.jsonSlot} />
                <span className={s.jsonKey}>{type}</span>
                <span className={s.jsonColon}>:</span>
                <span className={s.jsonValue} data-type={type}>
                  {text}
                </span>
              </div>
            ))}
          </div>
        </Piece>

        <Piece title="Instance and children">
          <div className={s.pieceRow}>
            <div className={s.picker}>
              <select aria-label="Instance" defaultValue="2">
                <option value="1">toast · 1</option>
                <option value="2">toast · 2</option>
              </select>
              <PickerIcon />
            </div>
          </div>
          <div className={s.pieceRow}>
            <button type="button" className={s.childButton}>
              <ChildIcon size={14} />
              card-form · 1
            </button>
            <button type="button" className={s.childButton} data-force="hover">
              <ChildIcon size={14} />
              hover
            </button>
          </div>
        </Piece>
      </div>

      <Piece title="Header buttons">
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.action} data-force={force}>
                Clear
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.action} data-tone="accent" data-force={force}>
                Release
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.pieceRow}>
          <Shown label="With a count">
            <button type="button" className={s.action} data-tone="accent">
              Release all
              <span className={s.pill}>2</span>
            </button>
          </Shown>
        </div>
      </Piece>

      <Piece title="Copy buttons">
        <div className={s.pieceRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.iconButton} data-force={force} aria-label="Copy context">
                <CopyIcon />
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.pieceRow}>
          <Shown label="JSON">
            <button type="button" className={s.iconButton} aria-label="Copy JSON">
              <CopyJsonIcon />
            </button>
          </Shown>
          <Shown label="Copied">
            <button type="button" className={s.iconButton} data-status="ok" aria-label="Copy context">
              <CheckIcon />
            </button>
          </Shown>
          <Shown label="Failed">
            <button type="button" className={s.iconButton} data-status="failed" aria-label="Copy JSON">
              <AlertIcon />
            </button>
          </Shown>
        </div>
      </Piece>

      <Piece title="Labels">
        <div className={s.pieceRow}>
          <Shown label="Count">
            <span className={s.counter}>7</span>
          </Shown>
          <Shown label="Previews">
            <span className={s.pill}>2</span>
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
        <div className={s.pieceRow}>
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
          <Shown label="Live context">
            <span className={s.liveLabel}>Live</span>
          </Shown>
        </div>
      </Piece>
    </div>
  );
}

interface EventRowProps {
  type: string;
  open: boolean;
  repeats?: number;
  payload?: string;
  from?: string;
  force?: ForcedState;
}

function EventRow({ type, open, repeats, payload = '', from, force }: EventRowProps) {
  return (
    <div>
      <button type="button" className={s.entryRow} aria-expanded={open} data-force={force}>
        <span className={s.slot}>
          <ChevronIcon size={12} />
        </span>
        <span className={s.eventType}>{type}</span>
        {repeats !== undefined && <span className={s.repeats}>×{repeats}</span>}
        <span className={s.payload}>{payload}</span>
        {from !== undefined && <span className={s.from}>{from}</span>}
        <span className={s.time}>14:02:24</span>
      </button>
      {open && (
        <dl className={s.details}>
          <dt>State</dt>
          <dd data-code>payment.error</dd>
          <dt>Sent</dt>
          <dd>14:02:24.226</dd>
          <dt>Payload</dt>
          <dd data-code>{payload}</dd>
        </dl>
      )}
    </div>
  );
}
