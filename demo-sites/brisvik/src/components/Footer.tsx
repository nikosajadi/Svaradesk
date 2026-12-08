import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-slate-600">
        <p>Demo store — fictional business</p>
        <nav aria-label="Footer">
          <ul className="flex gap-5">
            <li>
              <Link href="/shipping-returns/#shipping" className="hover:text-brand hover:underline">
                Shipping
              </Link>
            </li>
            <li>
              <Link href="/shipping-returns/#return-policy" className="hover:text-brand hover:underline">
                Return policy
              </Link>
            </li>
            <li>
              {/* The operator panel is outside this site, so a plain link without the basePath */}
              <a href="/panel/login/?demo=brisvik" className="hover:text-brand hover:underline">
                Staff login
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
