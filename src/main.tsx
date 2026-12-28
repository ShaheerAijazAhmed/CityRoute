import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { Logo } from "./components/UI/Logo.tsx";
import { AppStateProvider } from "./state/AppState.tsx";
import { setupNative } from "./native.ts";

void setupNative();

/** Shown while the Karachi road graph downloads: a route draws itself. */
function Loading({ error }: { error: string | null }) {
  return (
    <div className="grid h-full place-items-center bg-gradient-to-b from-white to-[#eef3fb]">
      <div className="flex flex-col items-center gap-5">
        <svg width="220" height="70" viewBox="0 0 220 70" aria-hidden>
          <path d="M10 56C40 56 40 14 80 14s40 42 80 42 38-30 50-30" fill="none" stroke="#dbe6f9" strokeWidth="6" strokeLinecap="round" />
          <path d="M10 56C40 56 40 14 80 14s40 42 80 42 38-30 50-30" fill="none" stroke="#1a73e8" strokeWidth="6" strokeLinecap="round" strokeDasharray="330" strokeDashoffset="330" style={{ animation: "draw 1.6s ease-in-out infinite alternate" }} />
          <circle cx="10" cy="56" r="7" fill="#fff" stroke="#188038" strokeWidth="4.5" />
          <circle cx="210" cy="26" r="7" fill="#d93025" stroke="#fff" strokeWidth="2" />
        </svg>
        <Logo />
        {error ? (
          <p className="max-w-xs text-center text-sm text-red-600">Couldn't load the map data: {error}</p>
        ) : (
          <p className="text-[12.5px] text-ink-400">Loading the Karachi road graph…</p>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppStateProvider fallback={(error) => <Loading error={error} />}>
      <App />
    </AppStateProvider>
  </StrictMode>,
);
