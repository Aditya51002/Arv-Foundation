import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import { Analytics } from "@vercel/analytics/react";
import App from "./App.jsx";
import "./index.css";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";

const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    sendDefaultPii: false,
    beforeSend(event) {
      if (event.request) {
        delete event.request.data;
        if (event.request.headers) {
          delete event.request.headers.authorization;
          delete event.request.headers.Authorization;
        }
      }
      return event;
    },
  });
}

const SentryFallback = ({ resetError }) => (
  <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 text-slate-800">
    <div className="max-w-md w-full rounded-2xl border border-slate-300 bg-white p-6 text-center space-y-4 shadow-sm">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="text-sm text-slate-600">
        An unexpected error occurred while rendering the page. Please try reloading.
      </p>
      <button
        type="button"
        onClick={() => {
          if (resetError) resetError();
          window.location.reload();
        }}
        className="rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-black hover:bg-amber-300 transition"
      >
        Reload Page
      </button>
    </div>
  </div>
);

const root = document.getElementById("root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <ThemeProvider>
        <LanguageProvider>
          <Sentry.ErrorBoundary fallback={({ resetError }) => <SentryFallback resetError={resetError} />}>
            <App />
          </Sentry.ErrorBoundary>
          <Analytics />
        </LanguageProvider>
      </ThemeProvider>
    </StrictMode>
  );
}
