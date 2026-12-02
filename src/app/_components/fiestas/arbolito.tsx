/**
 * A little Christmas tree in the same hand-drawn line as the rest: three
 * tiers with leafy edges, a string of gold beads, shiny ornaments, a star
 * with a soft glow, a red pot and two presents in the snow.
 *
 * Plain SVG, no images: a few hundred bytes more than the old one. Only the
 * lights and the glow move, by opacity (the CSS lives with the other
 * decorations and stays still for reduced motion).
 *
 * `simple` drops the small details for the tiny version in the top bar,
 * where they would only blur together.
 */

const LINEA = "#2a1d17";

/** A tier: apex at the top, a scalloped bottom edge like branch tips. */
function capa(top: number, base: number, ancho: number, puntas: number): string {
  const izq = 40 - ancho;
  const paso = (ancho * 2) / puntas;
  let d = `M40 ${top}L${izq} ${base}`;
  for (let i = 0; i < puntas; i++) {
    const x0 = izq + i * paso;
    d += `Q${x0 + paso / 2} ${base + 4.5} ${x0 + paso} ${base}`;
  }
  return `${d}Z`;
}

/** The lighter left half of a tier, as if the light came from the left. */
function brillo(top: number, base: number, ancho: number): string {
  return `M40 ${top}L${40 - ancho + 2} ${base - 1}Q${40 - ancho / 2} ${base + 2} 38 ${base}Z`;
}

const CAPAS = [
  { top: 34, base: 70, ancho: 28, puntas: 5, color: "#1f7a4a" },
  { top: 21, base: 54, ancho: 22, puntas: 4, color: "#23864f" },
  { top: 10, base: 38, ancho: 15, puntas: 3, color: "#2a9459" },
];

const ADORNOS: Array<{ x: number; y: number; r: number; color: string; luz: string }> = [
  { x: 22, y: 65, r: 3, color: "#e0353f", luz: "" },
  { x: 40, y: 68, r: 3.2, color: "#f2c94c", luz: "fiestas-luz-2" },
  { x: 58, y: 63, r: 3, color: "#4aa3e0", luz: "fiestas-luz-3" },
  { x: 29, y: 50, r: 2.7, color: "#4aa3e0", luz: "fiestas-luz-2" },
  { x: 50, y: 49, r: 2.7, color: "#e0353f", luz: "" },
  { x: 40, y: 33, r: 2.5, color: "#f2c94c", luz: "fiestas-luz-3" },
  { x: 35, y: 27, r: 2.1, color: "#e0353f", luz: "fiestas-luz-2" },
];

export function Arbolito({ className, simple = false }: { className?: string; simple?: boolean }) {
  const adornos = simple ? ADORNOS.filter((_, i) => i % 2 === 0) : ADORNOS;

  return (
    <svg viewBox="0 0 80 100" aria-hidden className={className}>
      {/* Snow on the ground */}
      {!simple && (
        <path
          d="M5 93q8-5 18-3t20-1 18 0 14 3v4H5Z"
          fill="#eef3f8"
          stroke={LINEA}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}

      <g stroke={LINEA} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        {/* Trunk and pot */}
        <rect x="35.5" y="68" width="9" height="11" rx="1.5" fill="#8a5a35" />
        <path d="M30 80h20l-2.2 12h-15.6Z" fill="#c8323c" />
        <rect x="28.5" y="77.5" width="23" height="4" rx="1.5" fill="#e8c15a" />

        {/* Tiers, bottom to top, each with its lighter side */}
        {CAPAS.map((c) => (
          <g key={c.top}>
            <path d={capa(c.top, c.base, c.ancho, c.puntas)} fill={c.color} />
            {!simple && <path d={brillo(c.top, c.base, c.ancho)} fill="#ffffff" fillOpacity="0.13" stroke="none" />}
          </g>
        ))}

        {/* Presents */}
        {!simple && (
          <>
            <rect x="11" y="82" width="13" height="10" rx="1" fill="#4aa3e0" />
            <path d="M17.5 82v10M11 86.5h13" stroke="#f2c94c" strokeWidth="1.8" fill="none" />
            <path d="M17.5 82q-3.5-4-5-1t5 1q3.5-4 5-1t-5 1" fill="#f2c94c" strokeWidth="1.2" />
            <rect x="55" y="80" width="14" height="12" rx="1" fill="#f2c94c" />
            <path d="M62 80v12M55 85h14" stroke="#c8323c" strokeWidth="1.8" fill="none" />
            <path d="M62 80q-3.5-4-5-1t5 1q3.5-4 5-1t-5 1" fill="#c8323c" strokeWidth="1.2" />
          </>
        )}
      </g>

      {/* A string of gold beads across the two lower tiers */}
      {!simple && (
        <g fill="none" stroke="#f2c94c" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="0 3.4">
          <path d="M22 59q19 11 35-3" />
          <path d="M26 45q14 8 28-3" />
        </g>
      )}

      {/* Ornaments: a shiny dot on each, so they read as glass */}
      <g stroke={LINEA} strokeWidth="1">
        {adornos.map((a) => (
          <g key={`${a.x}-${a.y}`} className={`fiestas-luz ${a.luz}`}>
            <circle cx={a.x} cy={a.y} r={a.r} fill={a.color} />
            {!simple && (
              <circle cx={a.x - a.r * 0.35} cy={a.y - a.r * 0.35} r={a.r * 0.3} fill="#ffffff" fillOpacity="0.75" stroke="none" />
            )}
          </g>
        ))}
      </g>

      {/* Star with a soft glow behind it */}
      {!simple && <circle className="fiestas-halo" cx="40" cy="9" r="9" fill="#f2c94c" fillOpacity="0.28" />}
      <path
        className="fiestas-estrella"
        d="m40 1.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L40 16.3l-5.8 3 1.1-6.4-4.7-4.6 6.5-.9Z"
        fill="#f2c94c"
        stroke={LINEA}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
