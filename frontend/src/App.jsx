import { useEffect, useState } from "react";

export default function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
      .then(setHealth)
      .catch((err) => setError(String(err)));
  }, []);

  const online = health?.database === "up";

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 p-8 shadow-2xl">
        <h1 className="text-3xl font-bold tracking-tight">
          Presenta
          <span className="ml-2 bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            starter
          </span>
        </h1>
        <p className="mt-2 text-slate-400">
          React + Vite + JSX + Tailwind CSS on the front,
          Express + Drizzle on the back.
        </p>

        <div className="mt-6 flex items-center gap-3 rounded-xl bg-slate-950/60 border border-slate-800 px-4 py-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              online
                ? "bg-emerald-400"
                : error
                  ? "bg-rose-400"
                  : "bg-amber-400 animate-pulse"
            }`}
          />
          <span className="text-sm">
            {error
              ? `API offline: ${error}`
              : health
                ? `API ${health.status} · database ${health.database}`
                : "Checking API..."}
          </span>
        </div>
      </div>
    </main>
  );
}
