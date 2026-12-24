type Props = { className?: string }

const PATHS = {
  learn: 'M4 7h16a1 1 0 011 1v8a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1zM7 10.5h.01M10.5 10.5h.01M14 10.5h.01M17 10.5h.01M8 14h8',
  practice: 'M13 3L5 13.5h6L10 21l9-11h-6.5L13 3z',
  exam: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l2.5 2M9.5 2.5h5M12 2.5V5',
  plan: 'M6 21V4M6 4.5h11l-2.5 4 2.5 4H6',
  analysis: 'M5 20v-7M12 20V4M19 20v-10',
  sun: 'M12 16.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19',
  moon: 'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z',
  soundOn: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11',
  soundOff: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM16 10l5 5M21 10l-5 5',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  share: 'M12 15V4M8 7.5L12 3.5l4 4M5 12.5V19a1 1 0 001 1h12a1 1 0 001-1v-6.5',
  check: 'M4.5 12.5l5 5 10-11',
  help: 'M9 9a3 3 0 115 2.2c-1.2 1-2 1.5-2 3M12 18h.01',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, className = 'h-5 w-5' }: Props & { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A keycap with the typing cursor on it. */
export function Logo({ className = 'h-7 w-7' }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="15" fill="var(--ink)" />
      <path d="M20 45h24" stroke="var(--desk)" strokeWidth="5" strokeLinecap="round" />
      <rect x="29" y="16" width="6" height="21" rx="3" fill="var(--sun-deep)" />
    </svg>
  )
}
