import { useEffect, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { moveIndex, moveOf } from '../utils/shortcut';

interface CountProps {
  value: number;
  /** What the number counts, for a screen reader. */
  label: string;
  /** The `data-part` of the count. */
  part?: string;
}

/** A small number in a chip. */
export function Count({ value, label, part = 'count' }: CountProps) {
  return (
    <span className="count" data-part={part}>
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

interface InstanceLabelProps {
  name: string;
  ordinal: number | undefined;
}

/**
 * The label of an instance: its name, and its number after it when its machine has more than one instance.
 * It is one part, so the label has the same form in a row, in a sentence and in a header.
 */
export function InstanceLabel({ name, ordinal }: InstanceLabelProps) {
  return (
    <span className="instance-label">
      <span className="instance-label-name" data-full="">
        {name}
      </span>
      {ordinal !== undefined && (
        // A real space, so that copied text and a screen reader have `toast 2`. In a row the gap of the label is the space that shows.
        <>
          {' '}
          <span className="ordinal">{ordinal}</span>
        </>
      )}
    </span>
  );
}

/** One choice of a `ChoiceSelect`. A choice that is off shows in the menu, and the user cannot select it. */
export interface Choice<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface ChoiceSelectProps<T extends string> {
  /** The name of the select for a screen reader. The text that shows is beside the select, in its control. */
  label: string;
  value: T;
  choices: ReadonlyArray<Choice<T>>;
  /** The id of the text that describes the select. */
  describedBy?: string;
  onSelect: (value: T) => void;
}

/**
 * A native select with no look of its own. It is over the text of its control, so the menu of the system opens from that text.
 * `onSelect` gets a value of the choices, not the string of the DOM.
 */
export function ChoiceSelect<T extends string>({ label, value, choices, describedBy, onSelect }: ChoiceSelectProps<T>) {
  return (
    <select
      aria-label={label}
      aria-describedby={describedBy}
      value={value}
      onChange={(event) => {
        const next = choices.find((choice) => choice.value === event.target.value);

        if (next) {
          onSelect(next.value);
        }
      }}
    >
      {choices.map((choice) => (
        <option key={choice.value} value={choice.value} disabled={choice.disabled}>
          {choice.label}
        </option>
      ))}
    </select>
  );
}

interface NoteProps {
  tone?: 'warn';
  icon: ReactNode;
  /** The `data-part` of the note. */
  part: string;
  children: ReactNode;
}

export function Note({ tone, icon, part, children }: NoteProps) {
  return (
    <p className="note" data-tone={tone} data-part={part}>
      {icon}
      <span>{children}</span>
    </p>
  );
}

interface EmptyProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}

export function Empty({ icon, title, children }: EmptyProps) {
  return (
    <div className="empty" data-part="empty">
      {icon}
      <h3 className="empty-title">{title}</h3>
      <p>{children}</p>
    </div>
  );
}

/** The least height of the thumb, and its distance from the ends of the scroll area, in px. */
const THUMB_LEAST = 24;
const THUMB_INSET = 4;

/** A ref for the `scrollerRef` of a Scroller, so that its owner can read the scroll area. */
export function useScrollerRef() {
  return useRef<HTMLDivElement>(null);
}

interface ScrollerProps {
  // The type of a ref object differs between React 18 and React 19, so it comes from the hook.
  scrollerRef?: ReturnType<typeof useScrollerRef>;
  children: ReactNode;
}

/**
 * A scroll area with a thumb of its own, which is over the content.
 * The scrollbar of the system takes width from the rows in a browser that draws it, so the area hides that scrollbar.
 */
export function Scroller({ scrollerRef, children }: ScrollerProps) {
  const own = useScrollerRef();
  const ref = scrollerRef ?? own;
  const thumbRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scroller = ref.current;
    const thumb = thumbRef.current;
    const Observer = window.ResizeObserver;

    if (!scroller || !thumb || !Observer) {
      return;
    }

    function sync(): void {
      if (!scroller || !thumb) {
        return;
      }

      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const over = scrollHeight - clientHeight;

      if (over <= 0) {
        thumb.hidden = true;

        return;
      }

      const track = clientHeight - THUMB_INSET * 2;
      const size = Math.max(THUMB_LEAST, (clientHeight / scrollHeight) * track);
      // While the content bounces past an end on iOS, scrollTop is under 0 or over the end, and the thumb stays at that end of the track.
      const top = Math.min(Math.max(scrollTop, 0), over);
      thumb.hidden = false;
      thumb.style.height = `${size}px`;
      thumb.style.transform = `translateY(${THUMB_INSET + (top / over) * (track - size)}px)`;
    }

    sync();
    scroller.addEventListener('scroll', sync, { passive: true });
    const observer = new Observer(sync);
    observer.observe(scroller);

    for (const child of scroller.children) {
      observer.observe(child);
    }

    return () => {
      scroller.removeEventListener('scroll', sync);
      observer.disconnect();
    };
  }, [ref]);

  return (
    <div className="scroll-area">
      <div ref={ref} className="scroller">
        {children}
      </div>
      <span ref={thumbRef} className="thumb" hidden />
    </div>
  );
}

/** Moves the focus through the rows of a list with the arrow keys, Home and End. */
export function moveRowFocus(event: KeyboardEvent<HTMLElement>, selector: string): void {
  if (event.defaultPrevented) {
    return;
  }

  const move = moveOf(event);

  if (!move) {
    return;
  }

  const rows = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
  event.preventDefault();
  // oxlint-disable-next-line unicorn/prefer-array-index-of -- indexOf() on these rows takes an HTMLElement, and the event target is an EventTarget.
  const index = rows.findIndex((row) => row === event.target);
  rows[moveIndex(index, rows.length, move)]?.focus();
}
