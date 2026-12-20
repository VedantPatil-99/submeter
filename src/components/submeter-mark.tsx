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
      <rect width="28" height="28" rx="8" className="fill-primary" />
      <path
        d="m5.75 12 8.25-4.25L22.25 12 14 16.25 5.75 12ZM5.75 16l8.25 4.25L22.25 16"
        className="stroke-primary-foreground"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
