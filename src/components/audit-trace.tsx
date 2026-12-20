export function AuditTrace({
  variant,
  className,
}: {
  readonly variant: "savings" | "share" | "method";
  readonly className?: string;
}) {
  return (
    <svg
      viewBox="0 0 256 156"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {variant === "savings" ? (
          <>
            <path
              d="M4 103h248M4 130h248M32 21v132M124 21v132M218 21v132"
              opacity=".24"
              strokeDasharray="2 5"
            />
            <path
              d="m25 61 30-15 30 15-30 15-30-15Zm0 0v56l30 15 30-15V61m-30 15v56m-30-54 30 15 30-15m-60 18 30 15 30-15"
              fill="currentColor"
              fillOpacity=".08"
            />
            <path
              d="m91 73 26-13 26 13-26 13-26-13Zm0 0v43l26 13 26-13V73m-26 13v43m-26-38 26 13 26-13"
              fill="currentColor"
              fillOpacity=".12"
            />
            <path
              d="m153 88 24-12 24 12-24 12-24-12Zm0 0v26l24 12 24-12V88m-24 12v26"
              fill="currentColor"
              fillOpacity=".18"
            />
            <path
              d="M47 25h49l25 14h33l22 15h41m-9-7 9 7-9 7"
              stroke="var(--audit-savings-bright)"
              strokeWidth="2"
            />
            <circle
              cx="47"
              cy="25"
              r="3"
              fill="var(--audit-savings-bright)"
              stroke="none"
            />
            <circle
              cx="121"
              cy="39"
              r="3"
              fill="var(--audit-savings-bright)"
              stroke="none"
            />
            <circle
              cx="176"
              cy="54"
              r="3"
              fill="var(--audit-savings-bright)"
              stroke="none"
            />
          </>
        ) : variant === "share" ? (
          <>
            <path
              d="M18 27h220M18 130h220M29 16v124m198-124v124"
              opacity=".24"
              strokeDasharray="2 5"
            />
            <path
              d="M22 78h61m75 0h29l28-28h24m-52 28 28 28h24"
              opacity=".68"
            />
            {[22, 187].map((x) => (
              <circle key={x} cx={x} cy="78" r="3.5" fill="var(--card)" />
            ))}
            <rect
              x="83"
              y="41"
              width="74"
              height="74"
              rx="12"
              fill="var(--card)"
            />
            <path
              d="M101 65h37m-37 10h25m-25 25V86m11 14V90m11 10V83m11 17V80"
              strokeWidth="2"
            />
            <rect
              x="211"
              y="41"
              width="29"
              height="18"
              rx="5"
              fill="var(--card)"
            />
            <rect
              x="211"
              y="97"
              width="29"
              height="18"
              rx="5"
              fill="var(--card)"
            />
            <path d="M219 50h13m-13 56h13" strokeWidth="1.5" />
          </>
        ) : (
          <>
            <path
              d="M13 78h39m54 0h31m60 0h46m-121 0 27-31h47m-74 31 27 31h47"
              opacity=".7"
            />
            <path
              d="M31 28v100m185-100v100M15 47h226M15 109h226"
              opacity=".24"
              strokeDasharray="2 5"
            />
            <rect
              x="52"
              y="51"
              width="54"
              height="54"
              rx="11"
              fill="var(--card)"
            />
            <path d="M67 68h24M67 78h18M67 88h14" strokeWidth="2" />
            {[47, 78, 109].map((y) => (
              <g key={y}>
                <rect
                  x="149"
                  y={y - 9}
                  width="47"
                  height="18"
                  rx="5"
                  fill="var(--card)"
                />
                <path d={`M159 ${y}h26`} strokeWidth="1.5" />
              </g>
            ))}
            <circle cx="15" cy="78" r="3.5" fill="var(--card)" />
            <circle cx="240" cy="78" r="3.5" fill="var(--card)" />
          </>
        )}
      </g>
    </svg>
  );
}
