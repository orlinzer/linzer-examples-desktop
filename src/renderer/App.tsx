import { useEffect, useState } from "react";
import { formatRuntimeSummary, type RuntimeInfo } from "../shared/ipc";

export function App() {
  const [count, setCount] = useState(0);
  const [runtimeInfo, setRuntimeInfo] = useState<RuntimeInfo | null>(null);

  useEffect(() => {
    let active = true;
    const loadRuntime = async () => {
      if (!window.desktopApi) {
        return;
      }
      const info = await window.desktopApi.getRuntimeInfo();
      if (active) {
        setRuntimeInfo(info);
      }
    };
    void loadRuntime();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="page">
      <header className="header">
        <span className="badge">Electron · React · TypeScript · Vite</span>
        <h1>linzer-examples-desktop</h1>
        <p className="subtitle">
          Starter Electron desktop app using contextIsolation, a sandboxed preload bridge, and typed
          IPC.
        </p>
      </header>

      <section className="card">
        <p className="label">Interactive Counter</p>
        <p className="count">{count}</p>
        <div className="actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setCount((value) => value + 1)}
          >
            Increment
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setCount(0)}>
            Reset
          </button>
        </div>
      </section>

      <footer className="footer">
        {runtimeInfo
          ? formatRuntimeSummary(runtimeInfo)
          : "Running in browser preview mode (Electron preload bridge unavailable)."}
      </footer>
    </main>
  );
}
