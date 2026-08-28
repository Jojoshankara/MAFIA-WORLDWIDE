import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import type { Product } from "../types";
import { formatPrice, useStore } from "../store/useStore";
import { useToast } from "./Toast";
import { HeartIcon } from "./Icons";
import GarmentSwatch, { ColourDots } from "./GarmentSwatch";
import ProductImage from "./ProductImage";

export default function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const wishlist = useStore((s) => s.wishlist);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);
  const toast = useToast();
  const wished = wishlist.includes(product.id);
  const backShot = product.colours[0]?.images?.[1];
  const onSale = !!product.compareAt && product.compareAt > product.price;

  return (
    <motion.article
      className="product-card"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: Math.min(index * 0.045, 0.4),
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <div className="product-card-media">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <GarmentSwatch product={product} size="card" />
          {/* Most of these designs put the artwork on the back, so reveal it
              on hover where a second photo exists. */}
          {backShot && (
            <ProductImage className="product-card-back" src={backShot} />
          )}
        </Link>

        {product.isNew && !onSale && <span className="product-badge">New</span>}
        {onSale && <span className="product-badge sale">Sale</span>}
        {product.stock === 0 && (
          <span className="product-badge">Sold out</span>
        )}

        <button
          className={`wish-btn${wished ? " active" : ""}`}
          onClick={() => {
            toggleWishlist(product.id);
            toast(wished ? "Removed from wishlist" : "Saved to wishlist");
          }}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
        >
          <HeartIcon />
        </button>

        <button
          className="quick-add"
          disabled={product.stock === 0}
          onClick={() => {
            addToCart(product, product.sizes[0], product.colours[0].name, 1);
            toast("Added to cart");
          }}
        >
          {product.stock === 0 ? "Sold out" : "Quick add"}
        </button>
      </div>

      <Link to={`/product/${product.slug}`} className="product-card-info">
        <span className="product-card-name">{product.name}</span>
        <span className="product-card-cat">
          {product.category} · {product.colours.length}{" "}
          {product.colours.length === 1 ? "colour" : "colours"}
        </span>
        <ColourDots colours={product.colours} compact />
        <span className="product-card-price">
          {formatPrice(product.price)}
          {onSale && <s>{formatPrice(product.compareAt!)}</s>}
        </span>
      </Link>
    </motion.article>
  );
}
