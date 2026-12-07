import type { Metadata } from "next";
import { menu } from "@/lib/menu";

export const metadata: Metadata = { title: "Menu" };

// Menu, on a framed card like a printed café menu
export default function MenuPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <div className="card p-6 sm:p-10">
        <h1 className="text-center font-serif text-4xl font-bold">Menu</h1>
        <p className="mt-1 text-center font-serif italic text-stone-600">Kafé Liyan · Baked every morning</p>

        <p className="mt-6 rounded-lg bg-amber-50 p-4 text-stone-800 ring-1 ring-amber-200">
          <strong>Allergies?</strong> Ask our staff, or write in the chat and a person will answer. Our bot never
          answers allergy questions.
        </p>

        <div className="mt-8 space-y-10">
          {menu.map((section) => (
            <section key={section.title} aria-labelledby={`menu-${section.title}`}>
              <h2
                id={`menu-${section.title}`}
                className="border-b border-stone-300 pb-2 font-serif text-2xl font-semibold"
              >
                {section.title}
              </h2>
              <ul className="mt-3 divide-y divide-stone-200">
                {section.items.map((item) => (
                  <li key={item.name} className="flex items-baseline justify-between gap-4 py-3">
                    <div>
                      <p className="font-medium">
                        {item.name}
                        {item.vegan && (
                          <span className="ml-2 rounded bg-green-100 px-1.5 py-0.5 text-xs font-semibold text-green-900">
                            Vegan
                          </span>
                        )}
                      </p>
                      {item.note && <p className="text-sm text-stone-600">{item.note}</p>}
                    </div>
                    <p className="shrink-0 tabular-nums">{item.price} SEK</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
