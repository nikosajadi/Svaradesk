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

          <section aria-labelledby="returns">
            <h2 id="returns" className="text-xl font-semibold">
              Returns
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li>You can return unused items within 30 days.</li>
              <li>Keep the tags on and use the return slip in the parcel.</li>
            </ul>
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
