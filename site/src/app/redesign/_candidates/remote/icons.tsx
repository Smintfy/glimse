/** Braces in front of a second sheet: a copy of the instance as JSON. It has the grid and the stroke of the shared icons. */
export function CopyJsonIcon({ size = 16 }: { size?: number }) {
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
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9.5 2.5H4.25A1.75 1.75 0 0 0 2.5 4.25V9.5" />
      <path d="M8.5 5.5c-.95 0-1.35.45-1.35 1.3v1.3c0 .75-.4 1.2-1.15 1.4.75.2 1.15.65 1.15 1.4v1.3c0 .85.4 1.3 1.35 1.3" />
      <path d="M11 5.5c.95 0 1.35.45 1.35 1.3v1.3c0 .75.4 1.2 1.15 1.4-.75.2-1.15.65-1.15 1.4v1.3c0 .85-.4 1.3-1.35 1.3" />
    </svg>
  );
}
