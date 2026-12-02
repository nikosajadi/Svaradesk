import type { Metadata } from "next";

export const metadata: Metadata = { title: "Opening hours" };

const hours = [
  { days: "Monday to Friday", time: "7-18" },
  { days: "Saturday and Sunday", time: "9-17" },
];

// Opening hours
export default function HoursPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-3xl font-bold">Opening hours</h1>

      <table className="mt-8 w-full max-w-md text-left">
        <caption className="sr-only">Opening hours</caption>
        <tbody className="divide-y divide-stone-200">
          {hours.map((h) => (
            <tr key={h.days}>
              <th scope="row" className="py-3 font-medium">
                {h.days}
              </th>
              <td className="py-3 tabular-nums">{h.time}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-10 space-y-3 leading-relaxed text-stone-800">
        <p>We don&apos;t take bookings, but groups over 8 can call us.</p>
        <p>Gift cards are for sale at the counter.</p>
      </div>
    </section>
  );
}
