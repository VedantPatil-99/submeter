import { useId } from "react";

export function AuditDiagram() {
  const id = useId();
  const grid = `${id}-grid`;
  const plate = `${id}-plate`;
  const active = `${id}-active`;

  return (
    <svg
      viewBox="0 0 552 340"
      className="block h-auto w-full"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <pattern id={grid} width="48" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M-24 12 24 36M0 0l48 24M24-12l48 24M-24 12l48-24M0 24 48 0m-24 36 48-24"
            stroke="currentColor"
            strokeOpacity=".16"
          />
        </pattern>
        <linearGradient id={plate} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--card)" />
          <stop offset="1" stopColor="var(--signal-surface)" />
        </linearGradient>
        <linearGradient id={active} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--primary)" stopOpacity=".12" />
          <stop offset="1" stopColor="var(--primary)" stopOpacity=".34" />
        </linearGradient>
      </defs>

      <g className="text-signal">
        <path
          d="M50 159 300 31l221 112v52L271 323 50 211Z"
          fill={`url(#${grid})`}
        />
        <path
          d="M50 159 300 31l221 112v52L271 323 50 211Z"
          stroke="currentColor"
          strokeOpacity=".22"
        />
        <path
          d="M20 139v-22h22m467-68h22v22M20 263v22h22m467 26h22v-22"
          stroke="currentColor"
          strokeOpacity=".52"
        />
        <path
          d="m45 207 66-33m32-8 88 45m86-7 65 33m69 5 63-32"
          stroke="currentColor"
          strokeOpacity=".55"
          strokeDasharray="3 5"
        />
        <path
          d="m161 158 59 30 28-14m76 24 66 33 23-12"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g fill="var(--card)" stroke="var(--primary)" strokeWidth="1.5">
          <circle cx="45" cy="207" r="3.5" />
          <circle cx="220" cy="188" r="3.5" />
          <circle cx="390" cy="231" r="3.5" />
          <circle cx="514" cy="210" r="3.5" />
        </g>
      </g>

      <g stroke="var(--signal)" strokeLinejoin="round">
        <path
          d="m62 141 69 35 69-35v15l-69 35-69-35Z"
          fill="var(--signal-surface)"
        />
        <path d="m62 141 69-35 69 35-69 35Z" fill={`url(#${plate})`} />
        <path d="M131 176v15" />
        {[22, 11, 0].map((offset) => (
          <g key={offset} transform={`translate(0 ${offset})`}>
            <path
              d="m87 110 44 22 45-22v8l-45 22-44-22Z"
              fill="var(--signal-surface)"
            />
            <path d="m87 110 44-22 45 22-45 22Z" fill={`url(#${plate})`} />
          </g>
        ))}
        <path
          d="m110 109 20 10m-12-14 20 10m-12-14 20 10"
          stroke="var(--primary)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>

      <g stroke="var(--signal)" strokeLinejoin="round">
        <path
          d="m196 172 82 42 82-42v21l-82 42-82-42Z"
          fill="var(--signal-surface)"
        />
        <path d="m196 172 82-42 82 42-82 42Z" fill={`url(#${plate})`} />
        <path d="m278 214 82-42v21l-82 42Z" fill={`url(#${active})`} />
        <path
          d="m214 173 64-32 64 32-64 32Z"
          strokeDasharray="2.5 4"
          opacity=".65"
        />
        <path
          d="m227 147 51 26 51-26v18l-51 26-51-26Z"
          fill="var(--signal-surface)"
        />
        <path d="m227 147 51-26 51 26-51 26Z" fill={`url(#${plate})`} />
        <path d="m278 173 51-26v18l-51 26Z" fill={`url(#${active})`} />
        <path
          d="m253 147 25-13 25 13-25 13Z"
          fill={`url(#${active})`}
          stroke="var(--primary)"
          strokeWidth="1.5"
        />
        <path
          d="m270 147 6 3 10-5"
          stroke="var(--primary)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="m220 199 9 4m8 4 9 4m8 4 9 4m40-3 17-9"
          stroke="var(--primary)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>

      <g stroke="var(--signal)" strokeLinejoin="round">
        <path
          d="m364 219 66 34 66-34v15l-66 34-66-34Z"
          fill="var(--signal-surface)"
        />
        <path d="m364 219 66-34 66 34-66 34Z" fill={`url(#${plate})`} />
        <path d="M430 253v15" />
        <path d="m395 154 60 30v47l-60-30Z" fill={`url(#${plate})`} />
        <path
          d="m395 154 7-4 60 30v47l-7 4v-47Z"
          fill="var(--signal-surface)"
        />
        <path
          d="m406 187 10 5v11l-10-5Zm14 1 10 5v17l-10-5Zm14 0 10 5v24l-10-5Z"
          fill={`url(#${active})`}
          stroke="var(--primary)"
        />
        <path d="m406 171 20 10" strokeLinecap="round" strokeWidth="1.5" />
      </g>

      <g fill="var(--signal)" className="font-mono text-[12px] font-medium">
        <text x="62" y="75">
          01 / WORKLOAD
        </text>
        <text x="220" y="104">
          02 / AUDIT
        </text>
        <text x="365" y="136">
          03 / REPORT
        </text>
      </g>
    </svg>
  );
}
