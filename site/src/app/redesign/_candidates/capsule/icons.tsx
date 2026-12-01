interface IconProps {
  size?: number;
  className?: string;
}

/**
 * Two chevrons that point right. CSS turns them for a left corner.
 * One chevron is the Back icon of the title row, so the collapse button has two.
 */
export function CollapseIcon({ size = 16, className }: IconProps) {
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
      <path d="M4 4.25L7.75 8 4 11.75M8.5 4.25L12.25 8 8.5 11.75" />
    </svg>
  );
}
