// Small drawings for the home page

export function BunIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <circle cx="24" cy="26" r="17" fill="#c98b4f" />
      <path d="M24 26 m0 -3 a3 3 0 1 1 -3 3 a6 6 0 1 0 6 -6 a9 9 0 1 1 -9 9" fill="none" stroke="#8a5a2b" strokeWidth="2.5" strokeLinecap="round" />
      {[[14, 16], [33, 15], [35, 33], [15, 35], [26, 12]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#fffaf0" />
      ))}
    </svg>
  );
}

export function LeafIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <path d="M10 38 Q8 12 40 8 Q42 36 10 38 Z" fill="#5b7f3a" />
      <path d="M12 36 Q22 24 34 14" fill="none" stroke="#dfe8cf" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CupIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <path d="M18 12 Q15 8 18 4 M25 12 Q22 8 25 4" fill="none" stroke="#a8a29e" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 18 L35 18 L32 36 Q31 40 27 40 L17 40 Q13 40 12 36 Z" fill="#fffaf0" stroke="#45612c" strokeWidth="2.5" />
      <path d="M35 22 Q42 22 41 28 Q40 33 33 32" fill="none" stroke="#45612c" strokeWidth="2.5" />
      <ellipse cx="22" cy="43" rx="17" ry="2.5" fill="#45612c" />
    </svg>
  );
}

// The café's logo: a coffee cup with steam and a fork, in a green circle
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#5b7f3a" />
      <circle cx="20" cy="20" r="16.5" fill="none" stroke="#dfe8cf" strokeWidth="1" />
      {/* Fork */}
      <g fill="none" stroke="#fffaf0" strokeWidth="1.6" strokeLinecap="round">
        <path d="M9.5 9.5 V14 M12 9.5 V14 M14.5 9.5 V14" />
        <path d="M9.5 14 Q9.5 17 12 17 Q14.5 17 14.5 14" />
        <path d="M12 17 V31" strokeWidth="2" />
      </g>
      {/* Steam */}
      <path d="M21 9 Q19.5 11 21 13 M25 9 Q23.5 11 25 13" fill="none" stroke="#dfe8cf" strokeWidth="1.4" strokeLinecap="round" />
      {/* Cup, handle and saucer */}
      <path d="M17 16 H29 L28 25 Q27.6 28 24.5 28 H21.5 Q18.4 28 18 25 Z" fill="#fffaf0" />
      <path d="M28.8 18 Q32.5 18 32 21.5 Q31.5 24.5 28.2 24" fill="none" stroke="#fffaf0" strokeWidth="1.8" />
      <path d="M16 30.5 H30" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
