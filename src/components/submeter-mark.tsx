export function SubmeterMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 256 256"
      width="28"
      height="28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M 60 24 H 220 V 64 H 76 V 108 H 128 L 88 148 H 36 V 48 Z"
        className="fill-[var(--audit-ink)] dark:fill-foreground"
      />
      <path
        d="M 196 232 H 36 V 192 H 180 V 148 H 128 L 168 108 H 220 V 208 Z"
        className="fill-primary"
      />
    </svg>
  );
}
