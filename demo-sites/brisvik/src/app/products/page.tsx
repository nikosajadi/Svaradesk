import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/lib/products";

export const metadata: Metadata = { title: "Products" };

// All products, on a framed card
export default function ProductsPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <div className="card p-6 sm:p-8">
        <h1 className="text-3xl font-bold">Products</h1>
        <p className="mt-2 text-slate-700">
          Every product page in a real store would have a size guide under the size picker.
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
