// Peta section situs. Beranda ("/") hanya berisi Home, Profil, dan Skills (sampai mission logs);
// section lain punya halaman sendiri. Dipakai header, menu cepat (M), dan menu pembuka.
export const SECTIONS = [
  { id: "home", page: "/", label: "Home", rn: "" },
  { id: "profile", page: "/", label: "Profil", rn: "I" },
  { id: "skills", page: "/", label: "Skills", rn: "II" },
  { id: "projects", page: "/proyek", label: "Proyek", rn: "III" },
  { id: "references", page: "/referensi", label: "Referensi", rn: "IV" },
  { id: "playground", page: "/playground", label: "Playground", rn: "V" },
  { id: "contact", page: "/kontak", label: "Kontak", rn: "VI" },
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
