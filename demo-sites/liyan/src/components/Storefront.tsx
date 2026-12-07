// Drawing of the café front: striped awning, lit window, a bistro table outside

const GREEN = "#45612c";
const CREAM = "#fbf8f1";
const WALL = "#f1e7d3";
const DARK = "#2b2b2b";
const LIGHT = "#f6d58e";

function BistroChair({ x, flip }: { x: number; flip?: boolean }) {
  const s = flip ? -1 : 1;
  return (
    <g stroke={DARK} strokeWidth="3" fill="none" strokeLinecap="round" transform={`translate(${x} 0) scale(${s} 1)`}>
      {/* Bentwood back */}
      <path d="M-10 276 Q-14 244 0 242 Q14 244 10 276" />
      <line x1="-12" y1="276" x2="12" y2="276" />
      <line x1="-10" y1="276" x2="-12" y2="304" />
      <line x1="10" y1="276" x2="12" y2="304" />
    </g>
  );
}

export function Storefront() {
  const stripes = Array.from({ length: 8 }, (_, i) => i);
  return (
    <svg viewBox="0 0 360 320" className="h-auto w-full" role="img" aria-label="Drawing of the café front with a striped awning">
      <defs>
        <pattern id="tiles" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill={CREAM} />
          <rect width="6" height="6" fill={DARK} />
          <rect x="6" y="6" width="6" height="6" fill={DARK} />
        </pattern>
      </defs>

      {/* Wall and sign */}
      <rect x="20" y="30" width="320" height="276" fill={WALL} rx="4" />
      <rect x="20" y="30" width="320" height="46" fill="#2f3a2a" rx="4" />
      <text x="180" y="61" textAnchor="middle" fill={WALL} fontFamily="Georgia, serif" fontSize="20" letterSpacing="5">
        KAFÉ LIYAN
      </text>

      {/* Awning: scallops first, stripes on top */}
      {stripes.map((i) => (
        <circle key={`s${i}`} cx={40 + i * 40} cy="112" r="20" fill={i % 2 ? CREAM : GREEN} />
      ))}
      {stripes.map((i) => (
        <rect key={`r${i}`} x={20 + i * 40} y="76" width="40" height="36" fill={i % 2 ? CREAM : GREEN} />
      ))}

      {/* Window with warm light */}
      <rect x="40" y="148" width="170" height="104" fill={LIGHT} stroke={GREEN} strokeWidth="6" />
      <line x1="125" y1="148" x2="125" y2="252" stroke={GREEN} strokeWidth="4" />
      {[70, 180].map((x) => (
        <g key={x}>
          <line x1={x} y1="151" x2={x} y2="166" stroke={DARK} strokeWidth="1.5" />
          <path d={`M${x - 9} 175 Q${x} 160 ${x + 9} 175 Z`} fill={DARK} />
        </g>
      ))}
      <text x="82" y="228" textAnchor="middle" fill={GREEN} fontFamily="Georgia, serif" fontStyle="italic" fontSize="24">
        Fika
      </text>
      {/* Cake stand behind the glass */}
      <path d="M150 230 L184 230 L176 236 L158 236 Z" fill="#c98b4f" />
      <path d="M154 230 Q167 208 180 230 Z" fill="#e9c9a0" />
      <line x1="167" y1="236" x2="167" y2="246" stroke={DARK} strokeWidth="2" />

      {/* Door */}
      <rect x="232" y="148" width="84" height="158" fill={GREEN} />
      <rect x="244" y="160" width="60" height="84" fill={LIGHT} opacity="0.85" />
      <text x="274" y="206" textAnchor="middle" fill={GREEN} fontFamily="Georgia, serif" fontSize="11">
        OPEN
      </text>
      <circle cx="302" cy="262" r="3.5" fill="#d8b25a" />

      {/* Plant by the door */}
      <circle cx="330" cy="268" r="8" fill="#6f9a48" />
      <circle cx="323" cy="276" r="7" fill="#5b7f3a" />
      <path d="M320 306 L323 284 L337 284 L340 306 Z" fill="#b5673e" />

      {/* Checkered pavement */}
      <rect x="0" y="304" width="360" height="16" fill="url(#tiles)" />

      {/* Bistro table with a cup */}
      <BistroChair x={78} />
      <BistroChair x={172} flip />
      <line x1="125" y1="272" x2="125" y2="304" stroke={DARK} strokeWidth="3" />
      <ellipse cx="125" cy="304" rx="14" ry="3" fill={DARK} />
      <ellipse cx="125" cy="272" rx="34" ry="5" fill={DARK} />
      <ellipse cx="125" cy="266" rx="10" ry="2.5" fill="#ffffff" />
      <path d="M118 256 L132 256 L130 266 L120 266 Z" fill="#ffffff" />
      <path d="M121 250 Q118 245 122 240 M128 250 Q125 245 129 240" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
    </svg>
  );
}
