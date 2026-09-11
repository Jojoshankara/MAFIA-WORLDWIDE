import type { Colourway, Product } from "../types";
import GarmentShape, { type ShapeName } from "./GarmentShape";
import ProductImage from "./ProductImage";

/** Fall back to a sensible silhouette when a piece does not declare one. */
function shapeFor(product: Product): ShapeName {
  if (product.silhouette) return product.silhouette;
  if (product.category === "headwear") return "cap";
  const t = `${product.name} ${product.tags.join(" ")}`.toLowerCase();
  if (t.includes("hoodie")) return "hoodie";
  if (t.includes("sweatpant") || t.includes("jogger")) return "pants";
  if (t.includes("jersey")) return "jersey";
  if (t.includes("tank") || t.includes("vest")) return "tank";
  if (t.includes("crop")) return "crop";
  if (t.includes("work shirt")) return "shirt";
  return "tee";
}

/**
 * Placeholder artwork for a piece, rendered in its actual colourway.
 * Used until real product photography is dropped into `public/` and set on
 * `product.img`. When an image exists it is rendered instead.
 */
export default function GarmentSwatch({
  product,
  colour,
  size = "card",
  frameAspect,
}: {
  product: Product;
  colour?: Colourway;
  size?: "card" | "hero" | "thumb";
  /** Passed through to the photo so it is sized by the garment, not the file. */
  frameAspect?: number;
}) {
  const way = colour ?? product.colours[0];

  // Prefer a photo of this specific colourway, then any product photo,
  // and only fall back to the drawn silhouette when neither exists.
  const photo = way?.images?.[0] ?? product.img;
  if (photo) {
    return (
      <ProductImage
        src={photo}
        alt={`${product.name} in ${way.name}`}
        frameAspect={frameAspect}
      />
    );
  }

  const label = product.graphicText ?? product.name;

  return (
    <div className={`garment garment-${size}`}>
      <GarmentShape
        shape={shapeFor(product)}
        colour={way}
        label={label}
        showLabel={size !== "thumb"}
      />
      {size !== "thumb" && <span className="garment-colour">{way.name}</span>}
    </div>
  );
}

/** Row of selectable colour dots. */
export function ColourDots({
  colours,
  selected,
  onSelect,
  compact = false,
}: {
  colours: Colourway[];
  selected?: string;
  onSelect?: (name: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "colour-dots compact" : "colour-dots"}>
      {colours.map((c) =>
        onSelect ? (
          <button
            key={c.name}
            type="button"
            className={`colour-dot${selected === c.name ? " active" : ""}`}
            style={{ background: c.hex }}
            onClick={() => onSelect(c.name)}
            aria-label={c.name}
            aria-pressed={selected === c.name}
            title={c.name}
          />
        ) : (
          <span
            key={c.name}
            className="colour-dot"
            style={{ background: c.hex }}
            title={c.name}
          />
        )
      )}
    </div>
  );
}
