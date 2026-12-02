import Link from "next/link";

// Home
export default function HomePage() {
  return (
    <>
      <section className="bg-brand text-white">
        <div className="mx-auto max-w-4xl px-4 py-20">
          <h1 className="max-w-xl font-serif text-4xl font-bold leading-tight sm:text-5xl">
            Coffee, cardamom buns and a quiet corner
          </h1>
          <p className="mt-4 max-w-lg text-lg text-green-50">
            A small neighbourhood café. We bake every morning and keep the music low.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/menu/"
              className="rounded-lg bg-white px-5 py-3 font-semibold text-brand hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              See the menu
            </Link>
            <Link
              href="/hours/"
              className="rounded-lg px-5 py-3 font-semibold text-white ring-1 ring-white/70 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Opening hours
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="about" className="mx-auto grid max-w-4xl gap-8 px-4 py-14 sm:grid-cols-3">
        <h2 id="about" className="sr-only">
          About the café
        </h2>
        <div>
          <h3 className="font-serif text-xl font-semibold">Baked here</h3>
          <p className="mt-2 text-stone-700">Buns and cakes come out of our own oven, from 6 in the morning.</p>
        </div>
        <div>
          <h3 className="font-serif text-xl font-semibold">Vegan options</h3>
          <p className="mt-2 text-stone-700">We always have vegan pastries, and oat milk costs nothing extra.</p>
        </div>
        <div>
          <h3 className="font-serif text-xl font-semibold">Stay a while</h3>
          <p className="mt-2 text-stone-700">Free wifi. The password is on your receipt.</p>
        </div>
      </section>
    </>
  );
}
