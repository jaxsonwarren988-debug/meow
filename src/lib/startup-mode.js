let override = null;
const listeners = new Set();

export function isSafeMode() {
  if (override !== null) return override;
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("safeMode") === "1";
}

export function subscribeStartupMode(listener) {
  listeners.add(listener);
  const onPopState = () => listener();
  if (typeof window !== "undefined") window.addEventListener("popstate", onPopState);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("popstate", onPopState);
  };
}

export function setSafeMode(enabled) {
  override = Boolean(enabled);
  for (const listener of listeners) listener();
}

export function getStartupModeServerSnapshot() {
  return false;
}
