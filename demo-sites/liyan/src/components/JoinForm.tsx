"use client";

import { useState, type FormEvent } from "react";

// Join form for the membership page. This is a demo: nothing is sent
// anywhere or saved, we only show a thank-you message.
export function JoinForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    setJoined(name.trim());
  }

  if (joined) {
    return (
      <p role="status" className="mt-4 rounded-lg bg-green-50 p-4 text-green-900 ring-1 ring-green-200">
        Welcome to the club, {joined}! Show your name at the counter for 10% off. See you soon.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <div>
        <label htmlFor="join-name" className="block text-sm font-medium">
          Name
        </label>
        <input
          id="join-name"
          required
          autoComplete="name"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 focus:border-brand focus:outline-2 focus:outline-brand"
        />
      </div>
      <div>
        <label htmlFor="join-email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="join-email"
          type="email"
          required
          autoComplete="email"
          maxLength={200}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 focus:border-brand focus:outline-2 focus:outline-brand"
        />
      </div>
      <button
        type="submit"
        className="w-full rounded-lg bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Join for free
      </button>
      <p className="text-center text-xs text-stone-500">Demo only. Nothing is saved or sent anywhere.</p>
    </form>
  );
}
