import type { ReactNode } from 'react'

type Props = {
  /** How far along the line the train is, 0 to 1. */
  progress: number
  /** Changes when the train starts a new trip, so it rolls in instead of reversing. */
  trip?: string | number
  /** Tailwind height classes for the band. */
  height: string
  /** The yellow station sign at the end of the line. */
  sign?: ReactNode
  children?: ReactNode
  className?: string
}

/** A city skyline with the train on its bridge. Day and night come from the theme colours. */
export function TrainScene({ progress, trip = 0, height, sign, children, className = '' }: Props) {
  const p = Math.min(1, Math.max(0, progress))
  return (
    <div
      className={`relative isolate overflow-hidden ${height} ${className}`}
      style={{ background: 'linear-gradient(var(--sky-top), var(--sky-low) 78%)' }}
    >
      <Sky />
      <City />
      {children}
      <div className="absolute inset-x-0 bottom-0 z-10 h-0">
        <div
          key={trip}
          className="train-in train-size absolute bottom-[25px] transition-[left] duration-300 ease-out"
          style={{ left: `calc(${(12 + p * 62).toFixed(2)}% + ${Math.round((1 - p) * 60)}px)`, transform: 'translateX(-100%)' }}
        >
          <Train />
        </div>
        {sign && (
          <div className="absolute bottom-[25px] right-3 flex flex-col items-center sm:right-[max(1.5rem,calc(50%_-_34rem))]">
            {sign}
            <span className="h-5 w-3 bg-night/80 sm:h-7 sm:w-4 dark:bg-[#8d96d8]" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  )
}

/** Yellow sign: a small line above, the main words below. */
export function Sign({
  label,
  children,
  big = false,
  stamp = false,
}: {
  label?: string
  children: ReactNode
  big?: boolean
  stamp?: boolean
}) {
  return (
    <div
      className={`sign-in sun-block text-center shadow-[0_5px_0_var(--sun-deep)] ${
        big ? 'rounded-3xl px-6 py-4 sm:px-10 sm:py-6' : 'rounded-2xl px-4 py-2 sm:px-6 sm:py-2.5'
      }`}
    >
      {label && (
        <p className={`font-semibold leading-tight ${big ? 'text-base' : 'text-sm'}`}>{label}</p>
      )}
      <p
        className={`title ${stamp ? 'exam-stamp' : ''} ${
          big ? 'text-3xl sm:text-5xl' : 'text-xl sm:text-3xl'
        }`}
      >
        {children}
      </p>
    </div>
  )
}

/** Kept above or to the right of the headings, so none sits behind a letter. */
const STARS: [number, number, number][] = [
  [90, 9, 2], [210, 13, 1.5], [330, 7, 2], [470, 12, 1.5], [560, 8, 2.5], [690, 11, 1.5],
  [800, 9, 2], [930, 78, 1.5], [1040, 36, 2], [1290, 30, 2], [1390, 72, 1.5],
]

function Sky() {
  return (
    <svg
      viewBox="0 0 1440 220"
      preserveAspectRatio="xMidYMin slice"
      className="absolute inset-x-0 top-0 h-[220px] w-full"
      aria-hidden="true"
    >
      <g fill="#ffffff" style={{ opacity: 'var(--stars)' }}>
        {STARS.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} />
        ))}
      </g>
      {/* Between the heading and the sign. Narrow screens have no free sky for it. */}
      <circle cx="940" cy="66" r="34" fill="var(--orb)" className="max-lg:hidden" />
      <g fill="var(--cloud)">
        <path transform="translate(26 26)" d="M930 66a18 18 0 0133-10 24 24 0 0145-4 17 17 0 0128 14 13 13 0 01-4 25h-98a13 13 0 01-4-25z" />
        <path d="M1262 118a14 14 0 0126-8 19 19 0 0136-3 13 13 0 0122 11 10 10 0 01-3 19h-78a10 10 0 01-3-19z" />
      </g>
    </svg>
  )
}

/** x, width, height of the front row of buildings. */
const TOWERS: [number, number, number][] = [
  [28, 74, 52], [112, 50, 74], [172, 84, 46], [330, 62, 66], [402, 92, 50], [506, 46, 80],
  [560, 78, 62], [820, 88, 76], [918, 54, 112], [982, 70, 88], [1064, 96, 62], [1204, 58, 104],
  [1272, 82, 76], [1364, 60, 96],
]

function City() {
  return (
    <svg
      viewBox="0 0 1440 220"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-0 h-[220px] w-full"
      aria-hidden="true"
    >
      <defs>
        <pattern id="td-windows" width="16" height="18" patternUnits="userSpaceOnUse">
          <rect x="4" y="5" width="7" height="8" rx="1.5" fill="var(--city-window)" />
        </pattern>
      </defs>
      <path
        d="M0 160h70v-22h48v16h66v-24h60v20h92v-14h54v-20h46v26h88v-24h72v14h84v-22h56v-26h52v36h96v-30h62v22h72v-42h50v42h86v-26h66v20h70v-34h60v32h40v100H0z"
        fill="var(--city-far)"
      />
      {/* Cable bridge */}
      <g stroke="var(--city-near)" fill="none">
        <path d="M720 88v104" strokeWidth="8" />
        <path
          d="M720 91L646 172M720 91L671 172M720 91L696 172M720 91L744 172M720 91L769 172M720 91L794 172M720 108L624 172M720 108L816 172"
          strokeWidth="2.5"
        />
      </g>
      {TOWERS.map(([x, w, h]) => (
        <g key={x}>
          <rect x={x} y={190 - h} width={w} height={h} rx="5" fill="var(--city-near)" />
          <rect x={x + 5} y={196 - h} width={w - 10} height={h - 18} fill="url(#td-windows)" />
        </g>
      ))}
      <path d="M0 176c160-26 300-22 460-4 180 20 330-18 520-8 170 8 300 18 460-6v62H0z" fill="var(--hill)" />
      <path d="M0 196c240-14 460-10 720 0s500-2 720-10v34H0z" fill="var(--ground)" />
      {/* The line */}
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${40 + i * 150} 204h34l-6 16h-22z`} fill="var(--deck-shade)" />
      ))}
      <rect y="195" width="1440" height="9" fill="var(--deck)" />
      <rect y="204" width="1440" height="4" fill="var(--deck-shade)" />
      <rect y="193" width="1440" height="2.5" fill="var(--rail)" />
    </svg>
  )
}

function Train() {
  return (
    <svg viewBox="0 0 700 76" className="block w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="td-beam" x1="0" x2="1">
          <stop offset="0" stopColor="#ffe98a" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffe98a" stopOpacity="0" />
        </linearGradient>
        <clipPath id="td-nose">
          <path d="M470 12H596c30 0 56 12 78 32 8 7 12 12 12 17 0 5-4 7-10 7H470z" />
        </clipPath>
      </defs>
      <path d="M676 50L900 30V84L676 60z" fill="url(#td-beam)" style={{ opacity: 'var(--beam)' }} />
      <path d="M8 68H676" stroke="#23264f" strokeWidth="9" strokeLinecap="round" strokeDasharray="54 26" />
      {[0, 235].map((x) => (
        <g key={x}>
          <rect x={x} y="12" width="229" height="56" rx="9" fill="#ffffff" />
          <path d={`M${x} 48h229v11a9 9 0 01-9 9H${x + 9}a9 9 0 01-9-9z`} fill="#ff5a1f" />
          <rect x={x} y="43" width="229" height="5" fill="#ffd02e" />
          <rect x={x + 9} y="21" width="211" height="17" rx="5" fill="#10123a" />
          <path d={`M${x + 24} 38l9-17h12l-9 17zM${x + 120} 38l9-17h18l-9 17z`} fill="#4f63b8" />
          <path d={`M${x + 70} 21v40M${x + 94} 21v40`} stroke="#c3d0e2" strokeWidth="2" />
        </g>
      ))}
      <rect x="229" y="22" width="6" height="40" fill="#23264f" />
      <rect x="464" y="22" width="6" height="40" fill="#23264f" />
      <g clipPath="url(#td-nose)">
        <rect x="470" y="8" width="230" height="64" fill="#ffffff" />
        <path d="M470 48h110c40 0 60-8 78-22l42 12v36H470z" fill="#ff5a1f" />
        <path d="M470 43h108c36 0 56-7 72-20l8 3c-18 15-40 22-78 22H470z" fill="#ffd02e" />
        <path d="M479 21h106a5 5 0 010 17H479z" fill="#10123a" />
        <path d="M604 17c18 3 34 10 47 20l-10 5c-14-6-28-12-37-25z" fill="#10123a" />
        <path d="M612 21c12 3 22 8 30 14l-6 3c-10-5-18-9-24-17z" fill="#6fa8ff" />
      </g>
      <path d="M660 50l16 7" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}
