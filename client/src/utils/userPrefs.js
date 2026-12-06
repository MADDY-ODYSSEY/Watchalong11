import { useSyncExternalStore } from "react";

function subscribeStorage(callback) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function useSavedUserName(fallback = "Fan") {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return localStorage.getItem("w11_username") || fallback;
      } catch {
        return fallback;
      }
    },
    () => fallback
  );
}

export function getInitials(name) {
  const clean = String(name || "?").trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
