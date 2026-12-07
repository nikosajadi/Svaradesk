import { ProductPicture } from "@/components/ProductPicture";
import { formatPrice, type Product } from "@/lib/products";

// A product card: picture, category, name and price.
// On hover the card lifts, the picture zooms in a little and the sizes slide up.
// Phones have no hover, so there the sizes are always shown.
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-brand/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative overflow-hidden">
        <div className="transition duration-500 group-hover:scale-105 group-hover:saturate-[1.15] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
          <ProductPicture product={product} />
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-dark/85 to-transparent px-3 pb-3 pt-8 opacity-0 transition duration-300 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          <p className="text-xs font-medium text-white">Sizes</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {product.sizes.map((size) => (
              <li key={size} className="rounded bg-white/95 px-2 py-0.5 text-xs font-semibold text-brand-dark">
                {size}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="space-y-1 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-500">{product.category}</p>
        <h3 className="font-semibold transition-colors group-hover:text-brand">{product.name}</h3>
        <p className="text-slate-700">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}
