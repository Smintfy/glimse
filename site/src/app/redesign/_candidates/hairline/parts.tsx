'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';
import { AlertIcon, CheckIcon, ChevronIcon, CloseIcon, CopyIcon, LockIcon, PickerIcon, SealIcon } from '@/app/redesign/_board/icons';
import type { ForcedState } from '@/app/redesign/_board/scene';
import s from './hairline.module.css';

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
    <div className={s.part}>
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

interface LeafProps {
  name: string;
  glyph?: 'live' | 'live-hidden' | 'requested' | 'filled';
  force?: ForcedState;
  marks?: readonly ('R' | 'F')[];
  used?: 'R' | 'F';
  unavailable?: boolean;
  depth?: number;
}

function Leaf({ name, glyph, force, marks = ['F'], used, unavailable = false, depth = 1 }: LeafProps) {
  return (
    <button
      type="button"
      className={cn(s.node, s.leaf)}
      style={{ '--depth': depth }}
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
          <span key={mark} className={s.mark} data-used={used === mark || undefined}>
            {mark}
          </span>
        ))}
      </span>
    </button>
  );
}

function Segments({ selected, disabled }: { selected: number; disabled?: number }) {
  return (
    <div className={s.segments} style={{ '--index': selected }}>
      {['Recorded', 'Fixture', 'Live'].map((label, index) => (
        <span key={label} className={s.segment}>
          <button type="button" aria-checked={index === selected} disabled={index === disabled}>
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

export function HairlineParts() {
  return (
    <div className={cn(s.root, s.parts)}>
      <Part title="Launcher">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.launcher} data-force={force}>
                <SealIcon size={18} />
              </button>
            </Shown>
          ))}
          <Shown label="Preview">
            <button type="button" className={s.launcher} data-previewing>
              <SealIcon size={18} />
              <span className={s.badge}>1</span>
            </button>
          </Shown>
          <Shown label="Twelve">
            <button type="button" className={s.launcher} data-previewing>
              <SealIcon size={18} />
              <span className={s.badge}>12</span>
            </button>
          </Shown>
        </div>
      </Part>

      <Part title="Icon button">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.iconButton} data-force={force}>
                <CloseIcon />
              </button>
            </Shown>
          ))}
        </div>
      </Part>

      <Part title="Button">
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={label}>
              <button type="button" className={s.button} data-force={force}>
                <CopyIcon size={14} />
                Copy JSON
              </button>
            </Shown>
          ))}
        </div>
        <div className={s.partRow}>
          <Shown label="Copied">
            <button type="button" className={s.button} data-status="ok">
              <CheckIcon size={14} />
              Copied
            </button>
          </Shown>
          <Shown label="Failed">
            <button type="button" className={s.button} data-status="failed">
              <AlertIcon size={14} />
              Copy failed
            </button>
          </Shown>
          <Shown label="With a count">
            <button type="button" className={s.button}>
              Release all
              <span className={s.buttonCount}>2</span>
            </button>
          </Shown>
        </div>
        <div className={s.partRow}>
          {states.map(({ label, force }) => (
            <Shown key={label} label={`Small, ${label.toLowerCase()}`}>
              <button type="button" className={s.button} data-size="small" data-tone="accent" data-force={force}>
                Release
              </button>
            </Shown>
          ))}
        </div>
      </Part>

      <Part title="Labels">
        <div className={s.partRow}>
          <Shown label="Count">
            <span className={s.count}>7</span>
          </Shown>
          <Shown label="Instances">
            <span className={s.times}>×3</span>
          </Shown>
          <Shown label="Child">
            <span className={s.tag}>child</span>
          </Shown>
          <Shown label="Preview">
            <span className={s.previewPill}>Preview · 2</span>
          </Shown>
          <Shown label="In a row">
            <span className={s.previewPill} data-size="small">
              Preview
            </span>
          </Shown>
        </div>
        <div className={s.partRow}>
          <Shown label="Recorded">
            <span className={s.mark}>R</span>
          </Shown>
          <Shown label="Fixture">
            <span className={s.mark}>F</span>
          </Shown>
          <Shown label="In use">
            <span className={s.mark} data-used>
              F
            </span>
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
        <div className={s.partStack}>
          <button type="button" className={cn(s.node, s.group)} style={{ '--depth': 0 }} aria-expanded="true">
            <span className={s.slot}>
              <ChevronIcon size={12} />
            </span>
            <span className={s.key}>open group</span>
          </button>
          <button type="button" className={cn(s.node, s.group)} style={{ '--depth': 0 }} aria-expanded="false">
            <span className={s.slot}>
              <ChevronIcon size={12} />
            </span>
            <span className={s.key}>closed group</span>
          </button>
          <Leaf name="rest" />
          <Leaf name="hover" force="hover" />
          <Leaf name="focus" force="focus" />
          <Leaf name="live" glyph="live" marks={['R', 'F']} />
          <Leaf name="live, under a preview" glyph="live-hidden" marks={['R', 'F']} />
          <Leaf name="previewed" glyph="requested" marks={['R', 'F']} used="F" />
          <Leaf name="filled" glyph="filled" />
          <Leaf name="no data" marks={[]} unavailable />
        </div>
      </Part>

      <Part title="Context source">
        <div className={s.partRow}>
          <Segments selected={0} />
        </div>
        <div className={s.partRow}>
          <Segments selected={1} disabled={0} />
        </div>
        <div className={s.partRow}>
          <Segments selected={2} disabled={0} />
        </div>
        <div className={s.partRow}>
          <span className={s.liveLabel}>Live</span>
        </div>
      </Part>

      <Part title="Context values">
        <div className={s.json}>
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
      </Part>

      <Part title="Notes">
        <p className={s.note} data-tone="warn">
          <AlertIcon size={14} />
          <span>
            <code>success</code> has no data to preview.
          </span>
        </p>
        <p className={s.note}>
          <LockIcon size={14} />
          <span>
            Read-only. This is a child of <code>checkout · 1</code>.
          </span>
        </p>
        <p className={s.hint}>Events that the UI sends during a preview show here.</p>
      </Part>

      <Part title="Instance picker">
        <div className={s.instance} style={{ margin: 0 }}>
          <select aria-label="Instance" defaultValue="2">
            <option value="1">toast · 1</option>
            <option value="2">toast · 2</option>
          </select>
          <span className={s.instanceDot} />
          <PickerIcon />
        </div>
      </Part>

      <Part title="Keys and tooltips">
        <div className={s.partRow}>
          {['⌥S', '↑', '↓', 'Enter', 'Esc'].map((key) => (
            <kbd key={key} className={s.keycap}>
              {key}
            </kbd>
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
