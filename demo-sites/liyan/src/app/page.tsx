import Link from "next/link";
import { BunIcon, CupIcon, LeafIcon } from "@/components/Icons";
import { Storefront } from "@/components/Storefront";

// What's on the chalkboard today
const today = [
  { name: "Cardamom bun", price: 38 },
  { name: "Cardamom latte", price: 52 },
  { name: "Vegan apple cake", price: 45 },
  { name: "Soup of the day", price: 115 },
];

// Home
export default function HomePage() {
  return (
    <>
      <section className="bg-brand/90 text-white">
        <div className="awning" aria-hidden="true" />
        <div className="mx-auto grid max-w-4xl items-center gap-10 px-4 pb-16 pt-10 md:grid-cols-[1fr_20rem]">
          <div>
            <p className="font-serif text-sm uppercase tracking-[0.3em] text-green-100">Since 2019 · Fika every day</p>
            <h1 className="mt-3 max-w-xl font-serif text-4xl font-bold leading-tight sm:text-5xl">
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
          <div className="mx-auto w-full max-w-xs md:max-w-none">
            <Storefront />
          </div>
        </div>
      </section>

      <section aria-labelledby="about" className="mx-auto max-w-4xl px-4 py-14">
        <h2 id="about" className="sr-only">
          About the café
        </h2>
        <div className="card grid gap-8 p-8 sm:grid-cols-3">
          <div>
            <BunIcon />
            <h3 className="mt-3 font-serif text-xl font-semibold">Baked here</h3>
            <p className="mt-2 text-stone-700">Buns and cakes come out of our own oven, from 6 in the morning.</p>
          </div>
          <div>
            <LeafIcon />
            <h3 className="mt-3 font-serif text-xl font-semibold">Vegan options</h3>
            <p className="mt-2 text-stone-700">We always have vegan pastries, and oat milk costs nothing extra.</p>
          </div>
          <div>
            <CupIcon />
            <h3 className="mt-3 font-serif text-xl font-semibold">Stay a while</h3>
            <p className="mt-2 text-stone-700">Free wifi. The password is on your receipt.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="today" className="mx-auto grid max-w-4xl items-center gap-10 px-4 pb-16 md:grid-cols-2">
        <div className="rounded-md bg-[#2f3430] p-7 text-stone-100 shadow-lg ring-[10px] ring-[#8a6a48]">
          <h2 id="today" className="text-center font-serif text-2xl italic">
            Today at the counter
          </h2>
          <ul className="mt-5 space-y-3 font-serif text-lg">
            {today.map((item) => (
              <li key={item.name} className="flex items-baseline gap-2">
                <span>{item.name}</span>
                <span className="flex-1 border-b border-dotted border-stone-500" aria-hidden="true" />
                <span className="tabular-nums">{item.price} kr</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-7">
          <h2 className="font-serif text-2xl font-semibold">Fika, the Swedish way</h2>
          <p className="mt-3 leading-relaxed text-stone-700">
            A coffee, something sweet and a moment to slow down. Take a seat by the window or outside under the awning.
          </p>
          <p className="mt-3 leading-relaxed text-stone-700">
            Questions about the menu or opening hours? Use the chat in the corner. Allergy questions always go to a
            person, never to the bot.
          </p>
        </div>
      </section>
    </>
  );
}
