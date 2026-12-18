/** Fine line drawing of a fish, used as the one illustration on the home page. */
export function FishLine({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 260 110"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 55 C48 12 132 8 190 55 C132 102 48 98 14 55 Z" />
      <path d="M190 55 L246 24 C238 40 236 48 238 55 C236 62 238 70 246 86 Z" />
      <path d="M88 24 C102 4 126 8 140 22" />
      <path d="M112 86 C122 100 140 100 150 88" />
      <path d="M66 32 C80 44 80 66 66 78" />
      <circle cx="40" cy="51" r="3.2" />
      <path d="M100 55 C126 48 156 48 186 55" strokeDasharray="1 5" />
    </svg>
  );
}
