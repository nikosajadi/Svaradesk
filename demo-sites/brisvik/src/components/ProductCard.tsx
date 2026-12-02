import { formatPrice, type Product } from "@/lib/products";

// A product with a color block in place of a photo
export function ProductCard({ product }: { product: Product }) {
  const [main, second] = product.colors;
  return (
    <article className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
      <div
        className="aspect-[4/3]"
        style={{ background: `linear-gradient(135deg, ${main} 0 60%, ${second} 60% 100%)` }}
        aria-hidden="true"
      />
      <div className="space-y-1 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-500">{product.category}</p>
        <h3 className="font-semibold">{product.name}</h3>
        <p className="text-slate-700">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}
