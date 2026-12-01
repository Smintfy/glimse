interface IconProps {
  size?: number;
  className?: string;
}

/** A ring with a dot in it: the state that a preview shows. */
export function TargetIcon({ size = 12, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" className={className} aria-hidden="true" focusable="false">
      <circle cx="6" cy="6" r="4.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="6" cy="6" r="1.75" fill="currentColor" />
    </svg>
  );
}
