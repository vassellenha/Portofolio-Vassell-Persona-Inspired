// Preferensi tampilan yang dipakai Settings (menu cepat), navbar, dan komponen animasi.
// Semua disimpan di localStorage dan dipasang ke <html> oleh skrip inline sebelum paint.
//   tema   : localStorage "theme" (dark|light)       -> html.dark
//   motion : localStorage "vea:motion" (full|reduced) -> html.rm ; tanpa nilai = ikuti setelan OS
export const MOTION_KEY = "vea:motion";

// Gerak dikurangi? (setelan user, atau setelan OS bila user belum memilih)
export function prefersReduced() {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("rm");
}

export function getMotion() {
  return prefersReduced() ? "reduced" : "full";
}

export function setMotion(m) {
  const reduced = m === "reduced";
  document.documentElement.classList.toggle("rm", reduced);
  try {
    localStorage.setItem(MOTION_KEY, reduced ? "reduced" : "full");
  } catch {}
  window.dispatchEvent(new CustomEvent("p3:prefs"));
}

export function isDark() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

export function setTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {}
  window.dispatchEvent(new CustomEvent("p3:prefs"));
}
