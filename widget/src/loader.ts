// widget.js
// A website adds this with one tag:
//   <script src="https://<server>/widget.js" data-key="pk_..." async></script>
// It draws a chat bubble and opens the chat in an iframe. The bubble lives in a
// closed shadow root and the chat in an iframe, so the site's CSS can't touch them.

(() => {
  const script = document.currentScript as HTMLScriptElement | null;
  const key = script?.dataset.key;
  if (!script || !key) {
    console.warn("Svaradesk: add data-key to the widget script tag");
    return;
  }
  const origin = new URL(script.src).origin;

  // Markup
  const host = document.createElement("div");
  host.setAttribute("data-svaradesk", "");
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .panel {
        position: fixed; right: 20px; bottom: 92px; z-index: 2147483000;
        width: min(370px, calc(100vw - 24px)); height: min(560px, calc(100vh - 112px));
        border-radius: 16px; overflow: hidden; background: #fff;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
      }
      .panel[hidden] { display: none; }
      iframe { width: 100%; height: 100%; border: 0; display: block; }
      .bubble {
        position: fixed; right: 20px; bottom: 20px; z-index: 2147483000;
        width: 60px; height: 60px; border-radius: 50%; border: 0; padding: 0;
        background: var(--brand, #333); color: #fff; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      }
      .bubble:focus-visible { outline: 3px solid #fff; box-shadow: 0 0 0 6px var(--brand, #333); }
      /* Hops like a ball while the chat is closed, so visitors notice it.
         Stops on hover (easier to click) and for people who turned off animations. */
      .bubble.bounce { animation: hop 2.6s ease-in-out infinite; }
      .bubble.bounce:hover { animation-play-state: paused; }
      @keyframes hop {
        0%, 40%, 100% { transform: translateY(0); }
        10% { transform: translateY(-16px); }
        20% { transform: translateY(0) scale(1.06, 0.94); }
        28% { transform: translateY(-7px); }
        34% { transform: translateY(0); }
      }
      @media (prefers-reduced-motion: reduce) {
        .bubble.bounce { animation: none; }
      }
      svg { width: 28px; height: 28px; }
    </style>
    <div class="panel" hidden>
      <iframe title="Chat with us"></iframe>
    </div>
    <button class="bubble bounce" type="button" aria-label="Open chat" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.4 1.2 4.6 3.1 6.1L4 21l4.2-2.1c1.2.4 2.5.6 3.8.6 5.5 0 10-3.8 10-8.5S17.5 3 12 3z"/>
      </svg>
    </button>
  `;

  const panel = root.querySelector<HTMLDivElement>(".panel")!;
  const iframe = root.querySelector<HTMLIFrameElement>("iframe")!;
  const bubble = root.querySelector<HTMLButtonElement>(".bubble")!;
  // The chat gets the site's origin too, so links to the site can open in the same tab
  iframe.src = `${origin}/widget/frame.html?key=${encodeURIComponent(key)}&site=${encodeURIComponent(location.origin)}`;

  // Open and close
  let open = false;
  function setOpen(value: boolean) {
    open = value;
    panel.hidden = !open;
    bubble.setAttribute("aria-expanded", String(open));
    bubble.setAttribute("aria-label", open ? "Close chat" : "Open chat");
    // Only bounce while the chat is closed
    bubble.classList.toggle("bounce", !open);
    iframe.contentWindow?.postMessage({ type: open ? "svaradesk:open" : "svaradesk:close" }, origin);
    if (open) iframe.focus();
    else bubble.focus();
  }

  bubble.addEventListener("click", () => setOpen(!open));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open) setOpen(false);
  });

  // Messages from the chat inside the iframe
  window.addEventListener("message", (e) => {
    if (e.origin !== origin || e.source !== iframe.contentWindow) return;
    const data = e.data as { type?: string; color?: string };
    if (data.type === "svaradesk:ready" && typeof data.color === "string" && /^#[0-9a-f]{6}$/i.test(data.color)) {
      host.style.setProperty("--brand", data.color);
    }
    if (data.type === "svaradesk:close" && open) setOpen(false);
  });

  document.body.appendChild(host);
})();
