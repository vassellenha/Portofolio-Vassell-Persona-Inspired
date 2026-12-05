// Layar loading ala Persona 3 Reload (diambil dari gameplay: perpindahan area).
// Di game: tirai hitam diagonal menyapu dari kanan ke kiri dengan garis biru di tepi depannya, layar hitam
// sebentar selama memuat, lalu tirai yang sama menyapu keluar ke kiri membuka layar baru.
// Dibuat cepat (~0.75 detik total) supaya tetap ramah pengguna. Reduced Motion = langsung pindah.
import { prefersReduced } from "./prefs";

const IN = 230; // ms tirai menutup
const HOLD = 160; // ms minimal layar hitam (memberi waktu halaman/komponen terpasang)
const OUT = 300; // ms tirai membuka
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Jalankan `update` (boleh async) di balik tirai loading.
 * @returns {Promise<void>} selesai setelah tirai terbuka lagi
 */
export async function loadingWipe(update) {
  if (typeof document === "undefined" || prefersReduced()) {
    await update?.();
    return;
  }
  const root = document.documentElement;
  const el = document.createElement("div");
  el.className = "p3-load";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<i class="p3-load-edge"></i>';
  document.body.appendChild(el);
  root.classList.add("loading");
  // tirai: jajar genjang miring, mulai di luar kanan layar
  const ease = "cubic-bezier(.55,.06,.3,1)";
  try {
    await el.animate([{ transform: "translateX(115%)" }, { transform: "translateX(0%)" }], { duration: IN, easing: ease, fill: "forwards" }).finished;
  } catch {}
  try {
    await Promise.all([update?.(), wait(HOLD)]);
  } catch (e) {
    console.error(e);
  }
  // dua frame supaya layar baru sudah tergambar di balik tirai
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  try {
    await el.animate([{ transform: "translateX(0%)" }, { transform: "translateX(-118%)" }], { duration: OUT, easing: ease, fill: "forwards" }).finished;
  } catch {}
  el.remove();
  root.classList.remove("loading");
}
