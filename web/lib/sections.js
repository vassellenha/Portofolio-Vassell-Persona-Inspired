import { playSfx } from "./sfx";
// Peta section situs. Beranda ("/") hanya berisi Home, Profil, dan Skills (sampai mission logs);
// section lain punya halaman sendiri. Dipakai header, menu cepat (M), dan menu pembuka.
import { prefersReduced } from "./prefs";
export const SECTIONS = [
  { id: "home", page: "/", label: "Home", k: "nav.home", rn: "" },
  { id: "profile", page: "/", label: "Profil", k: "nav.profile", rn: "I" },
  { id: "skills", page: "/", label: "Skills", k: "nav.skills", rn: "II" },
  { id: "projects", page: "/proyek", label: "Proyek", k: "nav.projects", rn: "III" },
  { id: "references", page: "/referensi", label: "Referensi", k: "nav.references", rn: "IV" },
  { id: "playground", page: "/playground", label: "Playground", k: "nav.playground", rn: "V" },
  { id: "contact", page: "/kontak", label: "Kontak", k: "nav.contact", rn: "VI" },
];

const byId = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));

/** "#projects" atau "projects" -> URL tujuan ("/proyek", "/#profile", "/"). */
export function sectionHref(idOrHash) {
  const id = String(idOrHash).replace(/^#/, "");
  const s = byId[id];
  if (!s) return "/";
  if (s.page !== "/") return s.page;
  return id === "home" ? "/" : `/#${id}`;
}

/** Halaman tempat section berada. */
export const sectionPage = (idOrHash) => byId[String(idOrHash).replace(/^#/, "")]?.page ?? "/";

/**
 * Pindah ke section: di halaman yang sama cukup gulir, beda halaman pakai router (tanpa reload,
 * jadi musik Jukebox tetap jalan). `router` = hasil useRouter().
 */
export function goSection(router, idOrHash, { smooth = true } = {}) {
  const id = String(idOrHash).replace(/^#/, "");
  const page = sectionPage(id);
  if (page === location.pathname) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block: "start" });
    else window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "instant" });
    try {
      history.replaceState(null, "", page === "/" && id !== "home" ? `/#${id}` : page);
    } catch {}
    return;
  }
  router.push(sectionHref(id));
}

/* ---------- transisi iris (meniru pindah layar di menu P3R) ----------
   Layar lama membiru, layar baru terbuka lewat lingkaran yang membesar dari titik yang dipilih.
   Pakai View Transitions API; browser yang belum mendukung langsung pindah tanpa animasi. */
const waitFor = (ok, ms = 2500) =>
  new Promise((res) => {
    const t0 = performance.now();
    // setTimeout, bukan rAF: selama view transition berjalan browser menahan frame (rAF tidak terpanggil)
    const step = () => (ok() || performance.now() - t0 > ms ? res() : setTimeout(step, 16));
    step();
  });

/** Pindah ke URL ("/proyek", "/#profile", "/") lalu langsung ke posisinya (tanpa gulir halus). */
export async function navTo(router, href) {
  const url = new URL(href, location.href);
  const id = url.hash.slice(1);
  const jump = () => {
    const el = id && document.getElementById(id);
    const root = document.documentElement;
    const sb = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
    else window.scrollTo({ top: 0, behavior: "instant" });
    root.style.scrollBehavior = sb;
  };
  if (url.pathname !== location.pathname) {
    router.push(url.pathname + url.hash, { scroll: false });
    await waitFor(() => location.pathname === url.pathname && (!id || document.getElementById(id)));
  }
  jump();
  try {
    history.replaceState(history.state, "", url.pathname + (id && id !== "home" ? `#${id}` : ""));
  } catch {}
}

export function irisTransition(update, { x, y } = {}) {
  const root = document.documentElement;
  const W = innerWidth;
  const H = innerHeight;
  const cx = x ?? W / 2;
  const cy = y ?? H / 2;
  root.style.setProperty("--iris-x", `${cx}px`);
  root.style.setProperty("--iris-y", `${cy}px`);
  root.style.setProperty("--iris-r", `${Math.ceil(Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)))}px`);
  const reduce = prefersReduced();
  playSfx("flip"); // bunyi pergantian tab/layar menu
  if (!document.startViewTransition || reduce) return Promise.resolve(update());
  root.classList.add("iris");
  const vt = document.startViewTransition(update);
  vt.finished.finally(() => root.classList.remove("iris"));
  return vt.updateCallbackDone;
}

/** Ke section dengan transisi iris dari titik (x, y). */
export function irisGo(router, idOrHash, pt) {
  return irisTransition(() => navTo(router, sectionHref(idOrHash)), pt);
}
