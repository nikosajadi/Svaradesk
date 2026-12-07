import type { Product } from "@/lib/products";

// The picture on a product card: its photo if it has one, otherwise a simple drawing.
// main is the garment color, accent is used for details and the backdrop.

type Colors = { main: string; accent: string };

// Light garments get a thin outline so they don't fade into the backdrop
const OUTLINE = "#cfc8b6";
const SHADE = "rgba(0,0,0,0.14)";

// A long-sleeved top, used by the sweater, jackets and shirt
const LONG_TOP =
  "M160 60 L120 72 Q98 80 92 104 L76 220 L108 228 L126 128 L128 252 L272 252 L274 128 L292 228 L324 220 L308 104 Q302 80 280 72 L240 60 Q200 86 160 60 Z";

function Sweater({ main, accent }: Colors) {
  return (
    <>
      <path d={LONG_TOP} fill={main} />
      <path d="M160 60 Q200 86 240 60" fill="none" stroke={accent} strokeWidth="8" />
      {/* Nordic pattern across the chest */}
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={140 + i * 15} y="108" width="9" height="9" fill={accent} transform={`rotate(45 ${144.5 + i * 15} 112.5)`} />
      ))}
      {Array.from({ length: 17 }, (_, i) => (
        <circle key={i} cx={136 + i * 8} cy="132" r="2" fill={accent} />
      ))}
      <rect x="128" y="240" width="144" height="12" fill={accent} />
      <path d="M76 220 L108 228 L105 242 L73 234 Z M324 220 L292 228 L295 242 L327 234 Z" fill={accent} />
    </>
  );
}

function RainJacket({ main, accent }: Colors) {
  return (
    <>
      <path d="M162 64 Q160 24 200 20 Q240 24 238 64 Z" fill={main} />
      <path d="M162 64 Q160 24 200 20 Q240 24 238 64 Z" fill={SHADE} />
      <path d={LONG_TOP.replace(/252/g, "262")} fill={main} />
      <path d="M170 62 Q200 40 230 62 Q200 72 170 62 Z" fill={accent} />
      <line x1="200" y1="70" x2="200" y2="262" stroke={accent} strokeWidth="3" />
      <line x1="126" y1="122" x2="274" y2="122" stroke={SHADE} strokeWidth="2" />
      <rect x="140" y="190" width="42" height="10" rx="2" fill={SHADE} />
      <rect x="218" y="190" width="42" height="10" rx="2" fill={SHADE} />
      <path d="M76 220 L108 228 L105 240 L73 232 Z M324 220 L292 228 L295 240 L327 232 Z" fill={accent} />
      <circle cx="186" cy="56" r="3" fill={accent} />
      <circle cx="214" cy="56" r="3" fill={accent} />
    </>
  );
}

function LinenShirt({ main, accent }: Colors) {
  return (
    <>
      <path d={LONG_TOP} fill={main} stroke={OUTLINE} strokeWidth="2" />
      <path d="M78 206 L110 214 L108 228 L76 220 Z M322 206 L290 214 L292 228 L324 220 Z" fill={OUTLINE} />
      <path d="M160 60 L200 94 L174 102 Z M240 60 L200 94 L226 102 Z" fill={main} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
      <line x1="200" y1="94" x2="200" y2="252" stroke={OUTLINE} strokeWidth="2" />
      {[112, 136, 160, 184, 208, 232].map((y) => (
        <circle key={y} cx="200" cy={y} r="3" fill={accent} />
      ))}
      <rect x="220" y="118" width="26" height="28" rx="2" fill="none" stroke={OUTLINE} strokeWidth="2" />
    </>
  );
}

function Chinos({ main, accent }: Colors) {
  return (
    <>
      <path d="M140 50 L260 50 L268 260 L214 260 L200 122 L186 260 L132 260 Z" fill={main} />
      <rect x="140" y="50" width="120" height="14" fill={SHADE} />
      {[152, 176, 224, 248].map((x) => (
        <rect key={x} x={x} y="48" width="5" height="18" fill={main} />
      ))}
      <path d="M148 64 Q164 88 152 106 M252 64 Q236 88 248 106 M200 64 L200 120" fill="none" stroke={SHADE} strokeWidth="2" />
      <rect x="132" y="248" width="54" height="12" fill={SHADE} />
      <rect x="214" y="248" width="54" height="12" fill={SHADE} />
      <circle cx="200" cy="57" r="3" fill={accent} />
    </>
  );
}

function Beanie({ main, accent }: Colors) {
  return (
    <>
      <path d="M124 196 Q122 74 200 72 Q278 74 276 196 Z" fill={main} />
      {[-60, -30, 0, 30, 60].map((dx) => (
        <path key={dx} d={`M${200 + dx * 0.3} 76 Q${200 + dx} 130 ${200 + dx * 1.2} 192`} fill="none" stroke={SHADE} strokeWidth="2" />
      ))}
      <rect x="114" y="180" width="172" height="50" rx="10" fill={main} />
      <rect x="114" y="180" width="172" height="50" rx="10" fill={SHADE} />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={i} x1={124 + i * 10} y1="184" x2={124 + i * 10} y2="226" stroke={SHADE} strokeWidth="2" />
      ))}
      <rect x="184" y="196" width="32" height="18" rx="2" fill={accent} />
    </>
  );
}

function Parka({ main, accent }: Colors) {
  const fur = "#e7dccb";
  return (
    <>
      <path d="M160 66 Q158 22 200 18 Q242 22 240 66 Z" fill={main} />
      <path d={LONG_TOP.replace(/252/g, "272")} fill={main} />
      <path d="M166 64 Q200 30 234 64" fill="none" stroke={fur} strokeWidth="12" strokeLinecap="round" strokeDasharray="3 2" />
      <line x1="200" y1="70" x2="200" y2="272" stroke={accent} strokeWidth="4" />
      <line x1="128" y1="172" x2="272" y2="172" stroke={accent} strokeWidth="2" strokeDasharray="6 4" />
      <rect x="138" y="198" width="46" height="44" rx="4" fill={SHADE} />
      <rect x="216" y="198" width="46" height="44" rx="4" fill={SHADE} />
      <rect x="138" y="198" width="46" height="12" rx="3" fill={accent} />
      <rect x="216" y="198" width="46" height="12" rx="3" fill={accent} />
      <path d="M76 220 L108 228 L105 240 L73 232 Z M324 220 L292 228 L295 240 L327 232 Z" fill={accent} />
    </>
  );
}

function Tee({ main, accent }: Colors) {
  return (
    <>
      <path
        d="M160 60 L118 74 Q100 80 92 98 L80 140 L116 150 L126 124 L128 252 L272 252 L274 124 L284 150 L320 140 L308 98 Q300 80 282 74 L240 60 Q200 84 160 60 Z"
        fill={main}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <path d="M160 60 Q200 84 240 60" fill="none" stroke={OUTLINE} strokeWidth="5" />
      {/* Small mountain print */}
      <path d="M180 124 L194 104 L202 114 L212 100 L226 124 Z" fill={accent} />
    </>
  );
}

function Scarf({ main, accent }: Colors) {
  return (
    <>
      <path d="M152 90 Q200 28 252 96" fill="none" stroke={main} strokeWidth="34" strokeLinecap="round" />
      <rect x="150" y="80" width="50" height="168" rx="6" fill={main} />
      <rect x="206" y="96" width="50" height="152" rx="6" fill={main} />
      <rect x="206" y="96" width="50" height="152" rx="6" fill={SHADE} />
      {[200, 222].map((y) => (
        <g key={y}>
          <rect x="150" y={y} width="50" height="8" fill={accent} />
          <rect x="206" y={y} width="50" height="8" fill={accent} />
        </g>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} stroke={main} strokeWidth="3" strokeLinecap="round">
          <line x1={155 + i * 6} y1="248" x2={155 + i * 6} y2="264" />
          <line x1={211 + i * 6} y1="248" x2={211 + i * 6} y2="264" />
        </g>
      ))}
    </>
  );
}

const DRAWINGS: Record<string, (c: Colors) => React.ReactNode> = {
  "wool-sweater": Sweater,
  "rain-jacket": RainJacket,
  "linen-shirt": LinenShirt,
  chinos: Chinos,
  beanie: Beanie,
  parka: Parka,
  tee: Tee,
  scarf: Scarf,
};

export function ProductPicture({ product }: { product: Product }) {
  const [main, accent] = product.colors;
  const draw = DRAWINGS[product.id];

  // A real photo wins over the drawing. The path includes the basePath from next.config.ts.
  // A plain <img>, since a static export has no image optimizer.
  if (product.photo) {
    return (
      <img
        src={`/demo/brisvik/products/${product.photo}`}
        alt=""
        loading="lazy"
        className="aspect-[4/3] w-full object-cover"
      />
    );
  }

  // A product without a drawing keeps the old color block
  if (!draw) {
    return (
      <div
        className="aspect-[4/3]"
        style={{ background: `linear-gradient(135deg, ${main} 0 60%, ${accent} 60% 100%)` }}
        aria-hidden="true"
      />
    );
  }

  return (
    <svg viewBox="0 0 400 300" className="aspect-[4/3] w-full" aria-hidden="true">
      <rect width="400" height="300" fill="#f6f3ec" />
      <rect width="400" height="300" fill={accent} opacity="0.22" />
      <rect y="236" width="400" height="64" fill="rgba(0,0,0,0.04)" />
      <ellipse cx="200" cy={product.id === "beanie" ? 236 : 276} rx="110" ry="9" fill="rgba(0,0,0,0.1)" />
      {draw({ main, accent })}
    </svg>
  );
}
