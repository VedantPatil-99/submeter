export function SubmeterMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      width="28"
      height="28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1.5"
        y="1.5"
        width="25"
        height="25"
        rx="6"
        className="fill-primary/10 stroke-primary"
        strokeWidth="1.75"
      />
      <path
        d="M7 9.5H21M7 14H17M7 18.5H12.5"
        className="stroke-primary"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="19" cy="18.5" r="2.25" className="fill-primary" />
    </svg>
  );
}
