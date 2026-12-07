import type { Metadata } from "next";
import { JoinForm } from "@/components/JoinForm";

export const metadata: Metadata = { title: "Membership" };

const perks = [
  { title: "10% off everything", text: "Coffee, buns, cakes and lunch. Every visit." },
  { title: "A free coffee on your birthday", text: "Any coffee you like, on us." },
  { title: "Free to join", text: "No fee, no card to carry. Just tell us your name at the counter." },
];

// Membership, on a framed card. The chat bot links here (#membership).
export default function MembershipPage() {
  return (
    <section id="membership" aria-labelledby="membership-title" className="mx-auto max-w-3xl scroll-mt-6 px-4 py-12">
      <div className="card p-6 sm:p-10">
        <h1 id="membership-title" className="text-center font-serif text-4xl font-bold">
          Membership
        </h1>
        <p className="mt-2 text-center font-serif italic text-stone-600">For regulars, and for people who want to be</p>

        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {perks.map((p) => (
            <li key={p.title} className="rounded-lg bg-white/70 p-4 text-center ring-1 ring-stone-200">
              <p className="font-serif text-lg font-semibold text-brand-dark">{p.title}</p>
              <p className="mt-1 text-sm text-stone-700">{p.text}</p>
            </li>
          ))}
        </ul>

        <div className="mx-auto mt-10 max-w-md">
          <h2 className="font-serif text-2xl font-semibold">Join</h2>
          <JoinForm />
        </div>
      </div>
    </section>
  );
}
