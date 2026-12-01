import type { ReactNode } from 'react';
import { logoPath } from '@/components/logo';

interface IconProps {
  size?: number;
  className?: string;
}

function Icon({ size = 16, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** The mark of kotick. */
export function SealIcon({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="8 8 104 104" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path fillRule="evenodd" d={logoPath} />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </Icon>
  );
}

export function BackIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.75 3.75L5.5 8l4.25 4.25" />
    </Icon>
  );
}

export function ForwardIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.25 3.75L10.5 8l-4.25 4.25" />
    </Icon>
  );
}

/** Points down. CSS turns it for a closed group. */
export function ChevronIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6l4 4 4-4" />
    </Icon>
  );
}

/** The arrows of a picker. */
export function PickerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.25 6.25L8 3.5l2.75 2.75M5.25 9.75L8 12.5l2.75-2.75" />
    </Icon>
  );
}

export function GearIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.29 3.3L6.74 1.52H9.26L9.71 3.3L11.21 4.17L12.98 3.67L14.24 5.85L12.92 7.13V8.87L14.24 10.15L12.98 12.33L11.21 11.83L9.71 12.7L9.26 14.48H6.74L6.29 12.7L4.79 11.83L3.02 12.33L1.76 10.15L3.08 8.87V7.13L1.76 5.85L3.02 3.67L4.79 4.17z" />
      <circle cx="8" cy="8" r="2" />
    </Icon>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
      <path d="M10.5 5.5V4.25A1.75 1.75 0 0 0 8.75 2.5h-4.5A1.75 1.75 0 0 0 2.5 4.25v4.5c0 .97.78 1.75 1.75 1.75H5.5" />
    </Icon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 8.5l3 3 6-7" />
    </Icon>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 2.5l6 10.5H2L8 2.5zM8 6.75v2.75M8 11.25v.01" />
    </Icon>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.75" />
      <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
    </Icon>
  );
}

/** A browser window, for the path of the page. */
export function WindowIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2.25" y="3" width="11.5" height="10" rx="2" />
      <path d="M2.25 6.25h11.5" />
    </Icon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M1.75 8S4 3.75 8 3.75 14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8z" />
      <circle cx="8" cy="8" r="1.75" />
    </Icon>
  );
}

export function KeyboardIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="1.75" y="4" width="12.5" height="8" rx="1.75" />
      <path d="M4.5 6.75h.01M7 6.75h.01M9.5 6.75h.01M12 6.75h.01M5 9.5h6" />
    </Icon>
  );
}

/** An arrow from a parent to its child. */
export function ChildIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 3.5v4.25a1.5 1.5 0 0 0 1.5 1.5H12M9.5 6.75L12 9.25l-2.5 2.5" />
    </Icon>
  );
}

export function BracesIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 2.75c-1.25 0-1.75.6-1.75 1.75v1.75c0 .9-.5 1.5-1.5 1.75 1 .25 1.5.85 1.5 1.75v1.75c0 1.15.5 1.75 1.75 1.75M10 2.75c1.25 0 1.75.6 1.75 1.75v1.75c0 .9.5 1.5 1.5 1.75-1 .25-1.5.85-1.5 1.75v1.75c0 1.15-.5 1.75-1.75 1.75" />
    </Icon>
  );
}

/** A lightning bolt, for the events. */
export function BoltIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.75 1.75L3.5 9h4l-.25 5.25L12.5 7h-4l.25-5.25z" />
    </Icon>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 4.25h8M5.5 8h8M5.5 11.75h8M2.5 4.25h.01M2.5 8h.01M2.5 11.75h.01" />
    </Icon>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.75 4.25h10.5M6.25 4.25V2.75h3.5v1.5M4 4.25l.6 8.1c.05.8.7 1.4 1.5 1.4h3.8c.8 0 1.45-.6 1.5-1.4l.6-8.1M6.75 7v4M9.25 7v4" />
    </Icon>
  );
}

/** A circle with a slash, for a release. */
export function ReleaseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M4 12L12 4" />
    </Icon>
  );
}
