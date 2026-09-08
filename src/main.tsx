import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { ensureFreshVersion, startVersionWatcher } from "./lib/appCache";

// Auto cache clear: if this build is newer than what the browser last ran,
// clear stale caches/service workers and reload once before rendering.
ensureFreshVersion().then((reloading) => {
  if (reloading) return;
  startVersionWatcher();
  createRoot(document.getElementById("root")!).render(<App />);
});
