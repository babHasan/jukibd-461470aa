// Automatic cache clearing: whenever a new build is deployed, the build
// version changes and we clear stale caches / service workers so every
// user always runs the latest version of the software.

declare const __APP_VERSION__: string;

const VERSION_KEY = "app_build_version";

// localStorage keys we must preserve across a cache clear (auth session etc.)
const KEEP_PREFIXES = ["sb-", "supabase", "app_build_version"];

export function getAppVersion(): string {
  return typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";
}

export async function clearAppCache(): Promise<void> {
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch (e) {
    console.warn("Cache storage clear failed:", e);
  }

  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch (e) {
    console.warn("Service worker unregister failed:", e);
  }

  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (KEEP_PREFIXES.some((p) => key.startsWith(p))) continue;
      toRemove.push(key);
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
  } catch (e) {
    console.warn("Storage clear failed:", e);
  }
}

let checking = false;

/**
 * Checks whether the running app version matches the last stored one.
 * If a new version is detected, clears caches and reloads once.
 * Returns true if a reload was triggered.
 */
export async function ensureFreshVersion(): Promise<boolean> {
  if (checking) return false;
  const current = getAppVersion();
  const stored = localStorage.getItem(VERSION_KEY);

  if (stored === current) return false;

  checking = true;
  localStorage.setItem(VERSION_KEY, current);
  await clearAppCache();
  // Force a full reload from the network so no stale assets remain.
  window.location.reload();
  return true;
}

/**
 * Periodically fetches the deployed index.html (bypassing cache) and
 * compares its embedded asset hash. If the server has a newer build,
 * caches are cleared and the page reloads.
 */
export function startVersionWatcher(intervalMs = 5 * 60 * 1000): () => void {
  const check = async () => {
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      const serverVersion = data?.version;
      if (!serverVersion) return;
      const stored = localStorage.getItem(VERSION_KEY);
      if (stored && serverVersion !== stored) {
        localStorage.setItem(VERSION_KEY, serverVersion);
        await clearAppCache();
        window.location.reload();
      }
    } catch {
      // Offline or unreachable — ignore.
    }
  };
  const id = setInterval(check, intervalMs);
  return () => clearInterval(id);
}
