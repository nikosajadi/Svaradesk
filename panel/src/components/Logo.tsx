// Svaradesk mark: a smiling face with a chat bubble. Same drawing as the tab icon (app/icon.svg).
export function Logo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="9" fill="#c0714f" />
      {/* Smiling face */}
      <circle cx="16" cy="23" r="10.5" fill="#fff" />
      <circle cx="12.5" cy="21" r="1.6" fill="#874a31" />
      <circle cx="19.5" cy="21" r="1.6" fill="#874a31" />
      <path d="M11 25.5 Q16 31 21 25.5" fill="none" stroke="#874a31" strokeWidth="2" strokeLinecap="round" />
      {/* Chat bubble with three dots */}
      <path
        d="M24 4.5 H34 a3.5 3.5 0 0 1 3.5 3.5 V14.5 a3.5 3.5 0 0 1 -3.5 3.5 H29 L24.5 22 V18 a3.5 3.5 0 0 1 -4 -3.5 V8 a3.5 3.5 0 0 1 3.5 -3.5 Z"
        fill="#f9e9dd"
        stroke="#c0714f"
        strokeWidth="1.5"
      />
      <circle cx="25.5" cy="11.3" r="1.2" fill="#c0714f" />
      <circle cx="29" cy="11.3" r="1.2" fill="#c0714f" />
      <circle cx="32.5" cy="11.3" r="1.2" fill="#c0714f" />
    </svg>
  );
}
