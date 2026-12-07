import type { Metadata } from "next";

export const metadata: Metadata = { title: "Shipping & returns" };

// Shipping and returns, on a framed card
export default function ShippingReturnsPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <div className="card p-6 sm:p-10">
        <h1 className="text-3xl font-bold">Shipping &amp; returns</h1>

        <div className="mt-8 space-y-8 leading-relaxed text-slate-800">
          <section aria-labelledby="shipping">
            <h2 id="shipping" className="text-xl font-semibold">
              Shipping
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li>Orders in Sweden arrive in 2-4 working days.</li>
              <li>Shipping is free on orders over 499 SEK. Smaller orders cost 49 SEK.</li>
              <li>You get an email with a tracking link when your order leaves us.</li>
            </ul>
          </section>

          {/* The full return policy. The chat bot links here (#return-policy). */}
          <section id="return-policy" aria-labelledby="returns" className="scroll-mt-6">
            <h2 id="returns" className="text-xl font-semibold">
              Return policy
            </h2>
            <p className="mt-3">Changed your mind? No problem. Here&apos;s how returns work.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li>You can return items within 30 days of delivery.</li>
              <li>Items must be unused, with the tags still on.</li>
              <li>Sale items can be returned too.</li>
              <li>We send the money back to the way you paid, within 5-7 working days after we get the parcel.</li>
            </ul>

            <h3 className="mt-5 font-semibold">How to start a return</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Fill in the return slip that came in your parcel.</li>
              <li>Pack the items with the slip, in the original bag if you still have it.</li>
              <li>Drop the parcel off at any PostNord service point.</li>
              <li>We email you when your refund is on its way.</li>
            </ol>
            <p className="mt-3 text-sm text-slate-600">Lost the slip? Write in the chat and we&apos;ll send you a new one.</p>
          </section>

          <section aria-labelledby="payment">
            <h2 id="payment" className="text-xl font-semibold">
              Payment
            </h2>
            <p className="mt-3">We take card, Swish and Klarna.</p>
          </section>

          <p className="rounded-lg bg-blue-50 p-4 ring-1 ring-blue-100">
            Problem with a payment or a refund? Write in the chat and a person will help you.
          </p>
        </div>
      </div>
    </section>
  );
}
