import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/lib/products";

// Home
export default function HomePage() {
  return (
    <>
      {/* Top section: the shop photo, sharp, with a dark fade behind the text */}
      <section className="hero relative overflow-hidden bg-brand-dark text-white">
        <div className="relative mx-auto max-w-5xl px-4 py-24 sm:py-32">
          <h1 className="max-w-xl text-4xl font-bold leading-tight sm:text-5xl">Simple clothes for Nordic weather</h1>
          <p className="mt-4 max-w-lg text-lg text-blue-100">
            Warm wool, honest cotton and jackets that keep the rain out. Made to be worn for years.
          </p>
          <Link
            href="/products/"
            className="mt-8 inline-block rounded-lg bg-white px-5 py-3 font-semibold text-brand hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            See all products
          </Link>
        </div>
      </section>

      <section aria-labelledby="perks" className="mx-auto max-w-5xl px-4 pt-10">
        <h2 id="perks" className="sr-only">
          Why shop with us
        </h2>
        <ul className="card grid gap-6 px-4 py-6 text-center sm:grid-cols-3">
          <li>
            <p className="font-semibold">Free shipping</p>
            <p className="text-sm text-slate-600">On orders over 499 SEK</p>
          </li>
          <li>
            <p className="font-semibold">30-day returns</p>
            <p className="text-sm text-slate-600">On unused items</p>
          </li>
          <li>
            <p className="font-semibold">Card, Swish or Klarna</p>
            <p className="text-sm text-slate-600">Pay the way you like</p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="popular" className="mx-auto max-w-5xl px-4 py-10">
        <div className="card p-6 sm:p-8">
          <h2 id="popular" className="text-2xl font-bold">
            Popular right now
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {products.slice(0, 3).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <p className="mt-8 text-slate-700">
            Questions about sizes or delivery? Use the chat in the corner. Our bot answers the common ones, and a
            person takes over when it can&apos;t.
          </p>
        </div>
      </section>
    </>
  );
}
