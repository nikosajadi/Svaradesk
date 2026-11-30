import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

const key = new URLSearchParams(location.search).get("key") ?? "";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App publicKey={key} />
  </StrictMode>,
);
