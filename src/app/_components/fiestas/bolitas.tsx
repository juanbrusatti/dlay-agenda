/**
 * Christmas baubles hanging from the bottom edge of the top bar, on red
 * ribbons, swinging a little.
 *
 * Each one is drawn with depth instead of flat color: a round gradient for
 * the glass, glitter, a soft reflection, a ridged gold cap and its ring.
 * Four kinds, like a real tree: red glitter, shiny red with gold lace, red
 * with a gold lattice and gold glitter.
 *
 * Same rules as the other decorations: nothing can be clicked (they ignore
 * the pointer), they swing with CSS only, stand still for reduced motion and
 * don't print. On a phone only some of them hang, so they don't crowd the
 * screen.
 */

type Tipo = "brillo" | "encaje" | "rombos" | "oro";

const BOLITAS: Array<{
  /** Where it hangs, as a share of the bar's width. */
  x: number;
  /** Ribbon length, px. */
  cinta: number;
  /** Ball size, px. */
  lado: number;
  tipo: Tipo;
  /**
   * Also hangs on narrow screens. Only short ones: there the page title starts
   * about 32px under the bar, and they must end before it.
   */
  movil?: boolean;
}> = [
  // Only on the right half: the left one sits over the page title.
  { x: 48, cinta: 10, lado: 24, tipo: "brillo" },
  { x: 55, cinta: 20, lado: 28, tipo: "rombos" },
  { x: 63, cinta: 6, lado: 22, tipo: "oro", movil: true },
  { x: 71, cinta: 28, lado: 34, tipo: "encaje" },
  { x: 80, cinta: 6, lado: 24, tipo: "brillo", movil: true },
  { x: 88, cinta: 24, lado: 28, tipo: "rombos" },
  { x: 96, cinta: 6, lado: 24, tipo: "oro", movil: true },
];

const CSS = `
.bolitas { position: absolute; left: 0; right: 0; top: 100%; height: 0; pointer-events: none; z-index: -1; }
.bolita {
  position: absolute; top: -2px; transform-origin: 50% 0;
  animation: bolita-hamaca 6s ease-in-out infinite;
}
.bolita-ancha { display: none; }
@media (min-width: 1024px) { .bolita-ancha { display: block; } }
@keyframes bolita-hamaca { 0%, 100% { transform: rotate(3deg); } 50% { transform: rotate(-3deg); } }
@media (prefers-reduced-motion: reduce) { .bolita { animation: none; } }
@media print { .bolitas { display: none; } }
`;

/** Shared gradients and patterns: defined once, used by every ball. */
function Definiciones() {
  return (
    <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
      <defs>
        <radialGradient id="bolita-rojo" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ff7a7f" />
          <stop offset="0.35" stopColor="#e0202c" />
          <stop offset="0.8" stopColor="#a10f19" />
          <stop offset="1" stopColor="#5e060c" />
        </radialGradient>
        <radialGradient id="bolita-oro" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff4cf" />
          <stop offset="0.35" stopColor="#e6c372" />
          <stop offset="0.8" stopColor="#b48631" />
          <stop offset="1" stopColor="#6d4c15" />
        </radialGradient>
        <linearGradient id="bolita-tapa" x1="0" x2="1">
          <stop offset="0" stopColor="#8a6a2a" />
          <stop offset="0.3" stopColor="#f6e3a4" />
          <stop offset="0.6" stopColor="#c9a24c" />
          <stop offset="1" stopColor="#7a5a1e" />
        </linearGradient>
        <radialGradient id="bolita-reflejo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        {/* Glitter: tiny scattered sparks */}
        <pattern id="bolita-purpurina" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1.2" r="0.45" fill="#ffffff" fillOpacity="0.55" />
          <circle cx="4.2" cy="2.6" r="0.35" fill="#ffd7d9" fillOpacity="0.5" />
          <circle cx="2.4" cy="4.8" r="0.4" fill="#ffffff" fillOpacity="0.4" />
          <circle cx="5.3" cy="5.4" r="0.3" fill="#3a0005" fillOpacity="0.35" />
        </pattern>
        <clipPath id="bolita-forma">
          <circle cx="20" cy="24" r="15" />
        </clipPath>
      </defs>
    </svg>
  );
}

/** One ball, in a 40×40 box: cap on top, glass below. */
function Bolita({ tipo }: { tipo: Tipo }) {
  const vidrio = tipo === "oro" ? "url(#bolita-oro)" : "url(#bolita-rojo)";
  return (
    <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden style={{ overflow: "visible" }}>
      <circle cx="20" cy="24" r="15" fill={vidrio} />

      <g clipPath="url(#bolita-forma)">
        {(tipo === "brillo" || tipo === "oro") && (
          <circle cx="20" cy="24" r="15" fill="url(#bolita-purpurina)" />
        )}
        {tipo === "rombos" && (
          <g stroke="#f3d98b" strokeWidth="0.9" strokeOpacity="0.9" fill="none">
            {/* A diamond lattice centred on the ball, with a gold dot where lines cross */}
            {[-20, -12, -4, 4, 12].map((c) => (
              <path key={`a${c}`} d={`M0 ${-c}L44 ${44 - c}`} />
            ))}
            {[28, 36, 44, 52, 60].map((c) => (
              <path key={`b${c}`} d={`M0 ${c}L44 ${c - 44}`} />
            ))}
            {[
              [20, 24], [12, 24], [28, 24], [20, 16], [20, 32],
              [16, 20], [24, 20], [16, 28], [24, 28],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="0.75" fill="#f3d98b" stroke="none" />
            ))}
          </g>
        )}
        {tipo === "encaje" && (
          <g fill="none" stroke="#f3d98b" strokeLinecap="round">
            {/* A lace band of gold dots and scallops around the bottom */}
            <path d="M5 29q3.75 4 7.5 0t7.5 0 7.5 0 7.5 0" strokeWidth="0.9" />
            <path d="M5 32.5q3.75 3 7.5 0t7.5 0 7.5 0 7.5 0" strokeWidth="0.7" strokeOpacity="0.8" />
            <path d="M6 35h28" strokeWidth="1.6" strokeDasharray="0 2.2" />
            <path d="M8.5 31v0M16 31v0M23.5 31v0M31 31v0" strokeWidth="1.6" />
          </g>
        )}
        {/* Darker rim, as glass is seen at an angle */}
        <circle cx="20" cy="24" r="14.6" fill="none" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.4" />
      </g>

      {/* Reflection: a soft window and a bright spot */}
      <ellipse cx="14" cy="17.5" rx="5.5" ry="3.6" fill="url(#bolita-reflejo)" transform="rotate(-30 14 17.5)" />
      <circle cx="12.6" cy="16.4" r="1.3" fill="#ffffff" fillOpacity="0.9" />
      <path d="M28.5 30.5q2.5-3 2.6-7" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />

      {/* Gold cap with ridges, and the ring the ribbon goes through */}
      <circle cx="20" cy="3.5" r="2.4" fill="none" stroke="#c9a24c" strokeWidth="1.1" />
      <rect x="16" y="5.5" width="8" height="5" rx="1" fill="url(#bolita-tapa)" />
      <path d="M17.6 6v4M19.2 6v4M20.8 6v4M22.4 6v4" stroke="#7a5a1e" strokeOpacity="0.55" strokeWidth="0.5" />
    </svg>
  );
}

export function BolitasNavidad() {
  return (
    <div className="bolitas" aria-hidden>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <Definiciones />
      {BOLITAS.map((b, i) => (
        <div
          key={b.x}
          className={b.movil ? "bolita" : "bolita bolita-ancha"}
          style={{
            left: `${b.x}%`,
            marginLeft: -b.lado / 2,
            width: b.lado,
            animationDuration: `${5 + (i % 3)}s`,
            animationDelay: `${-i * 0.7}s`,
          }}
        >
          {/* The red ribbon from the bar down to the ring */}
          <div
            style={{
              width: 1.5,
              height: b.cinta,
              margin: "0 auto",
              background: "linear-gradient(#b0141e, #e0353f)",
              borderRadius: 1,
            }}
          />
          <div style={{ width: b.lado, height: b.lado, marginTop: -b.lado * 0.04 }}>
            <Bolita tipo={b.tipo} />
          </div>
        </div>
      ))}
    </div>
  );
}
