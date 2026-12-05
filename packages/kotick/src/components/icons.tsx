import type { ReactNode } from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

function Svg({ size = 18, box = `0 0 ${size} ${size}`, className, children }: IconProps & { box?: string; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox={box} fill="none" className={className} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** A line icon on a 16px grid. */
function Line({ size = 16, className, children }: IconProps & { children: ReactNode }) {
  return (
    <Svg size={size} box="0 0 16 16" className={className}>
      <g stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </Svg>
  );
}

// The tools of the toolbar are solid. The small icons of the panel are lines.

/** The mark of kotick. */
export function SealIcon() {
  return (
    <Svg box="8 8 104 104">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 60A16 16 0 0 1 28 44L60 44A16 16 0 0 1 76 60L76 92A16 16 0 0 1 60 108L28 108A16 16 0 0 1 12 92zM76 12a32 32 0 1 0 0 64 32 32 0 0 0 0-64z"
      />
    </Svg>
  );
}

/** An arrow of the pointer, for the Pick tool. */
export function CursorIcon() {
  return (
    <Svg>
      <path d="M3.6 3.1 15 7.7l-4.7 1.9-1.9 4.7z" fill="currentColor" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
    </Svg>
  );
}

/** A switch that is on. The knob is a hole, so it takes the color of the button under it. */
export function SwitchIcon() {
  return (
    <Svg>
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M6 4.75h6a4.25 4.25 0 0 1 0 8.5H6a4.25 4.25 0 0 1 0-8.5Zm6 1.75a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"
      />
    </Svg>
  );
}

export function GearIcon() {
  return (
    <Svg size={20}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="currentColor"
        d="M12.7891 2.14643C12.9873 2.16408 13.1578 2.22827 13.3083 2.30024C13.4515 2.36881 13.6151 2.46393 13.7925 2.56636L14.5395 2.99767C14.717 3.10013 14.8813 3.19434 15.0123 3.28413C15.1498 3.37834 15.2902 3.49405 15.4046 3.65685C15.5703 3.89271 15.6638 4.17202 15.6732 4.46007C15.6797 4.65897 15.636 4.83601 15.5828 4.99393C15.5321 5.14432 15.4579 5.3183 15.3778 5.50662L15.2053 5.91027C15.5344 6.32888 15.8151 6.78822 16.0369 7.2799C16.0746 7.3633 16.1093 7.4486 16.1435 7.53381L16.5789 7.58752C16.7823 7.61231 16.9701 7.63435 17.1258 7.66564C17.2893 7.69852 17.4645 7.74937 17.6336 7.85444C17.8783 8.00657 18.0737 8.22713 18.1952 8.48837C18.2789 8.66879 18.3076 8.84879 18.3205 9.01496C18.3327 9.17321 18.3327 9.36271 18.3327 9.56746V10.4301C18.3327 10.635 18.3327 10.8244 18.3205 10.9827C18.3076 11.1489 18.2789 11.3287 18.1952 11.5092C18.0738 11.7706 17.8783 11.991 17.6336 12.1432C17.4645 12.2483 17.2893 12.2991 17.1258 12.332C16.9701 12.3633 16.7823 12.3861 16.5789 12.411L16.1443 12.463C15.9084 13.051 15.5904 13.5965 15.2053 14.0865L15.3778 14.491C15.458 14.6796 15.5328 14.854 15.5837 15.0045C15.6368 15.1624 15.6796 15.3395 15.6732 15.5384C15.6638 15.8264 15.5702 16.1058 15.4046 16.3416C15.2903 16.5042 15.1497 16.6194 15.0123 16.7135C14.8813 16.8033 14.717 16.8975 14.5395 17L13.7925 17.4313C13.6151 17.5337 13.4515 17.6288 13.3083 17.6974C13.1578 17.7694 12.9874 17.8335 12.7891 17.8512C12.502 17.8767 12.2139 17.8178 11.9598 17.682C11.7843 17.588 11.6525 17.4627 11.5423 17.3377C11.4373 17.2185 11.3237 17.0669 11.2005 16.9031L10.936 16.5524C10.6298 16.5958 10.3171 16.6199 9.99935 16.6199C9.68135 16.6199 9.36843 16.5959 9.06185 16.5524L8.79818 16.9031C8.67502 17.0669 8.56135 17.2185 8.45635 17.3377C8.34627 17.4627 8.21515 17.5889 8.03972 17.6827C7.78549 17.8187 7.49679 17.8775 7.20963 17.852C7.01128 17.8344 6.84083 17.7694 6.69043 17.6974C6.54717 17.6288 6.38363 17.5337 6.20622 17.4313L5.45915 17.0008C5.28164 16.8983 5.11738 16.8033 4.98633 16.7135C4.84898 16.6193 4.70837 16.5043 4.59407 16.3416C4.42847 16.1057 4.33493 15.8264 4.32552 15.5384C4.3191 15.3395 4.36262 15.1625 4.41585 15.0045C4.46662 14.854 4.54072 14.6795 4.62093 14.491L4.79264 14.0865C4.40757 13.5965 4.08939 13.051 3.85352 12.463L3.41976 12.411C3.21636 12.3861 3.02863 12.3633 2.87288 12.332C2.70942 12.2991 2.53418 12.2483 2.36507 12.1432C2.12037 11.991 1.92496 11.7706 1.80355 11.5092C1.71976 11.3287 1.69107 11.1489 1.67822 10.9827C1.666 10.8244 1.66602 10.635 1.66602 10.4301V9.56746C1.66602 9.36271 1.66598 9.17321 1.67822 9.01496C1.6911 8.84879 1.71974 8.66879 1.80355 8.48837C1.92501 8.22713 2.12039 8.00657 2.36507 7.85444C2.53416 7.74937 2.70946 7.69852 2.87288 7.66564C3.0286 7.63435 3.21642 7.61231 3.41976 7.58752L3.85433 7.53381C4.09025 6.94637 4.40774 6.40068 4.79264 5.91108L4.62093 5.50662C4.5408 5.3183 4.46657 5.14432 4.41585 4.99393C4.36266 4.83604 4.31907 4.65891 4.32552 4.46007C4.33497 4.17205 4.42844 3.89268 4.59407 3.65685C4.70847 3.49407 4.84889 3.37833 4.98633 3.28413C5.11736 3.19435 5.28171 3.10012 5.45915 2.99767L6.20622 2.56636C6.38362 2.46393 6.54719 2.36882 6.69043 2.30024C6.84081 2.22827 7.01133 2.16408 7.20963 2.14643C7.49673 2.12092 7.78553 2.17982 8.03972 2.31571C8.2151 2.40955 8.34627 2.53576 8.45635 2.66076C8.56135 2.77998 8.67502 2.93155 8.79818 3.09533L9.06185 3.44527C9.36835 3.40177 9.68143 3.37935 9.99935 3.37935C10.317 3.37935 10.6298 3.40187 10.936 3.44527L11.2005 3.09533C11.3238 2.93153 11.4373 2.77998 11.5423 2.66076C11.6524 2.53574 11.7836 2.40955 11.959 2.31571C12.2132 2.17982 12.502 2.12092 12.7891 2.14643ZM9.99935 7.49962C8.61877 7.49968 7.49947 8.61904 7.49935 9.99962C7.49951 11.3802 8.61877 12.4995 9.99935 12.4996C11.3799 12.4996 12.4992 11.3802 12.4993 9.99962C12.4992 8.61904 11.38 7.49962 9.99935 7.49962Z"
      />
    </Svg>
  );
}

export function GlobeIcon() {
  return (
    <Svg>
      <g stroke="currentColor" strokeWidth={1.25}>
        <circle cx={9} cy={9} r={6.4} />
        <ellipse cx={9} cy={9} rx={2.7} ry={6.4} />
        <path d="M2.9 6.9h12.2M2.9 11.1h12.2" />
      </g>
    </Svg>
  );
}

export function CloseIcon() {
  return (
    <Svg>
      <path d="m5 5 8 8m0-8-8 8" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" />
    </Svg>
  );
}

export function BackIcon() {
  return (
    <Svg size={16}>
      <path d="M9.75 3.75 5.5 8l4.25 4.25" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ForwardIcon() {
  return (
    <Svg size={16}>
      <path d="M6.25 3.75 10.5 8l-4.25 4.25" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** It points down. CSS turns it to the right for a closed row. */
export function ChevronIcon() {
  return (
    <Svg size={12}>
      <path d="m2.75 4.5 3.25 3.25L9.25 4.5" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function InfoIcon() {
  return (
    <Svg>
      <path fillRule="evenodd" fill="currentColor" d="M9 2a7 7 0 1 1 0 14A7 7 0 0 1 9 2Zm-.85 3.6v4.6h1.7V5.6h-1.7Zm.85 5.9a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
    </Svg>
  );
}

export function WarnIcon() {
  return (
    <Svg size={14}>
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M7.9 1.75a1.04 1.04 0 0 0-1.8 0L.9 10.9a1.04 1.04 0 0 0 .9 1.56h10.4a1.04 1.04 0 0 0 .9-1.56L7.9 1.75ZM6.3 5v3.4h1.4V5H6.3Zm.7 4.4a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7Z"
      />
    </Svg>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <Svg size={12} className={className}>
      <path d="M3.9 5.4V4a2.1 2.1 0 0 1 4.2 0v1.4" stroke="currentColor" strokeWidth={1.3} />
      <rect x={2.4} y={5.2} width={7.2} height={5.4} rx={1.2} fill="currentColor" />
    </Svg>
  );
}

/** The arrows of a picker. */
export function PickerIcon() {
  return (
    <Line size={12}>
      <path d="M5.25 6.25L8 3.5l2.75 2.75M5.25 9.75L8 12.5l2.75-2.75" />
    </Line>
  );
}

export function CopyIcon() {
  return (
    <Line>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
      <path d="M10.5 5.5V4.25A1.75 1.75 0 0 0 8.75 2.5h-4.5A1.75 1.75 0 0 0 2.5 4.25v4.5c0 .97.78 1.75 1.75 1.75H5.5" />
    </Line>
  );
}

export function BracesIcon() {
  return (
    <Line>
      <path d="M6 2.75c-1.25 0-1.75.6-1.75 1.75v1.75c0 .9-.5 1.5-1.5 1.75 1 .25 1.5.85 1.5 1.75v1.75c0 1.15.5 1.75 1.75 1.75M10 2.75c1.25 0 1.75.6 1.75 1.75v1.75c0 .9.5 1.5 1.5 1.75-1 .25-1.5.85-1.5 1.75v1.75c0 1.15-.5 1.75-1.75 1.75" />
    </Line>
  );
}

export function CheckIcon() {
  return (
    <Line>
      <path d="M3.5 8.5l3 3 6-7" />
    </Line>
  );
}

export function AlertIcon() {
  return (
    <Line>
      <path d="M8 2.5l6 10.5H2L8 2.5zM8 6.75v2.75M8 11.25v.01" />
    </Line>
  );
}

/** An arrow from a parent to its child. */
export function ChildIcon() {
  return (
    <Line size={14}>
      <path d="M4 3.5v4.25a1.5 1.5 0 0 0 1.5 1.5H12M9.5 6.75L12 9.25l-2.5 2.5" />
    </Line>
  );
}
