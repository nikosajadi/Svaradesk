import { ProductPicture } from "@/components/ProductPicture";
import { formatPrice, type Product } from "@/lib/products";

// A product card: picture, category, name and price
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
      <ProductPicture product={product} />
      <div className="space-y-1 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-500">{product.category}</p>
        <h3 className="font-semibold">{product.name}</h3>
        <p className="text-slate-700">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}
