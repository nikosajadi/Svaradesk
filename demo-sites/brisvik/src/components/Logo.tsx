// Small skier in a blue circle. The same drawing is the tab icon (app/icon.svg).
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <clipPath id="logo-clip">
        <circle cx="20" cy="20" r="19" />
      </clipPath>
      <circle cx="20" cy="20" r="19" fill="#1f4e79" />
      {/* Snowy slope */}
      <path d="M0 24 L40 34 V40 H0 Z" fill="#eaf2fa" clipPath="url(#logo-clip)" />
      {/* Skier: head, body, arm and pole */}
      <circle cx="23" cy="9.5" r="2.7" fill="#fff" />
      <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21.5 13 L17.5 19.5 L22.5 22 L20.5 27" />
        <path d="M20.5 14.5 L25.5 17.5" />
      </g>
      <path d="M25.5 17.5 L14 27.5" stroke="#cfe0f0" strokeWidth="1.3" strokeLinecap="round" />
      {/* Skis */}
      <path d="M10 26 L29 30.5 Q31.5 31 31 29" fill="none" stroke="#c0392b" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
