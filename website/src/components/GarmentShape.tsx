import type { Colourway } from "../types";

export type ShapeName =
  | "tee"
  | "crop"
  | "tank"
  | "hoodie"
  | "jersey"
  | "pants"
  | "cap"
  | "snapback"
  | "shirt";

/* Silhouette paths, all drawn in a 200x210 box. */
const PATHS: Record<ShapeName, string> = {
  tee:
    "M72,20 L48,28 L14,58 L10,96 L44,110 L44,196 L156,196 L156,110 L190,96 L186,58 L152,28 L128,20 C124,44 76,44 72,20 Z",
  crop:
    "M72,20 L48,28 L14,58 L10,96 L44,110 L44,150 L156,150 L156,110 L190,96 L186,58 L152,28 L128,20 C124,44 76,44 72,20 Z",
  tank:
    "M74,18 L54,26 L46,74 L46,196 L154,196 L154,74 L146,26 L126,18 C122,52 78,52 74,18 Z",
  hoodie:
    "M70,34 L44,44 L10,76 L6,116 L40,130 L40,198 L160,198 L160,130 L194,116 L190,76 L156,44 L130,34 Z",
  jersey:
    "M72,22 L48,30 L14,60 L10,98 L44,112 L44,196 L156,196 L156,112 L190,98 L186,60 L152,30 L128,22 L100,54 Z",
  pants:
    "M52,16 L148,16 L152,86 L142,198 L108,198 L100,110 L92,198 L58,198 L48,86 Z",
  cap:
    "M100,36 C146,36 176,70 178,118 L22,118 C24,70 54,36 100,36 Z M14,120 L192,120 C192,144 158,154 100,154 C42,154 14,144 14,120 Z",
  snapback:
    "M100,32 C148,32 178,68 180,116 L20,116 C22,68 52,32 100,32 Z M18,118 L196,118 L196,142 L18,142 Z",
  shirt:
    "M72,20 L48,28 L14,58 L10,96 L44,110 L44,196 L156,196 L156,110 L190,96 L186,58 L152,28 L128,20 L100,52 Z",
};

/** Extra detail drawn on top of the body, in ink colour. */
function Detail({ shape, ink }: { shape: ShapeName; ink: string }) {
  if (shape === "hoodie")
    return (
      <>
        <path
          d="M70,34 C78,14 122,14 130,34 C120,52 80,52 70,34 Z"
          fill={ink}
          opacity="0.28"
        />
        <path d="M74,130 L126,130 L126,158 L74,158 Z" fill={ink} opacity="0.18" />
      </>
    );
  if (shape === "jersey")
    return (
      <path d="M72,22 L100,54 L128,22 L128,30 L100,64 L72,30 Z" fill={ink} opacity="0.55" />
    );
  if (shape === "cap" || shape === "snapback")
    return <ellipse cx="100" cy="132" rx="34" ry="8" fill={ink} opacity="0.3" />;
  if (shape === "pants")
    return <path d="M52,16 L148,16 L149,32 L51,32 Z" fill={ink} opacity="0.25" />;
  if (shape === "shirt")
    return (
      <>
        <path d="M72,20 L100,52 L128,20 L128,28 L100,60 L72,28 Z" fill={ink} opacity="0.5" />
        <line x1="100" y1="60" x2="100" y2="196" stroke={ink} strokeWidth="2" opacity="0.3" />
      </>
    );
  return null;
}

/**
 * A recognisable garment silhouette in the piece's colourway, with its graphic
 * text set on the chest. Stands in for photography until real product shots
 * are dropped into `public/` and set on `product.img`.
 */
export default function GarmentShape({
  shape,
  colour,
  label,
  showLabel = true,
}: {
  shape: ShapeName;
  colour: Colourway;
  label?: string;
  showLabel?: boolean;
}) {
  const isHeadwear = shape === "cap" || shape === "snapback";
  const chestY = isHeadwear ? 88 : shape === "pants" ? 96 : 116;
  const words = (label ?? "").trim().split(/\s+/).filter(Boolean);
  /* Keep the chest print to three short lines so it stays legible small. */
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > 13 && line) {
      lines.push(line);
      line = w;
    } else {
      line = (line + " " + w).trim();
    }
    if (lines.length === 2 && line.length > 13) break;
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, 3);
  const fontSize = shown.length > 2 ? 12 : shown.length > 1 ? 14 : 17;

  return (
    <svg
      viewBox="0 0 200 210"
      className="garment-shape"
      role="img"
      aria-label={`${label ?? "Piece"} in ${colour.name}`}
    >
      <path
        d={PATHS[shape]}
        fill={colour.hex}
        stroke={colour.ink}
        strokeOpacity="0.22"
        strokeWidth="2"
      />
      <Detail shape={shape} ink={colour.ink} />
      {showLabel && shown.length > 0 && (
        <text
          x="100"
          y={chestY}
          textAnchor="middle"
          fill={colour.ink}
          fontSize={fontSize}
          fontWeight="800"
          letterSpacing="0.4"
        >
          {shown.map((l, i) => (
            <tspan key={i} x="100" dy={i === 0 ? 0 : fontSize + 2}>
              {l}
            </tspan>
          ))}
        </text>
      )}
    </svg>
  );
}
