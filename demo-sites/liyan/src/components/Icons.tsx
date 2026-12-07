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
