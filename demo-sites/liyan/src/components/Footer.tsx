export function Footer() {
  return (
    <footer className="bg-white">
      <div className="tiles" aria-hidden="true" />
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-stone-600">
        <p>Demo café — fictional business</p>
        {/* The operator panel is outside this site, so a plain link without the basePath */}
        <a href="/panel/login/?demo=liyan" className="hover:text-brand hover:underline">
          Staff login
        </a>
      </div>
    </footer>
  );
}
