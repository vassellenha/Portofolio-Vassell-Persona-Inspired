"use client";
// Menu cepat P3R, dibuka dari tombol Menu / tombol M. HANYA di portofolio yang sedang aktif:
// tidak bisa dibuka saat layar judul, start menu, transisi, atau opening (html.intro / html.iris).
// Esc, M, atau Tutup menutupnya tanpa pindah halaman (konteks sebelumnya dipulihkan), lewat transisi iris yang sama
// dengan memilih section (bukan hilang seketika).
// Memilih item pindah lewat transisi iris; Return to Title ("p3:quit-title", lihat Intro.jsx) kembali ke PRESS ANY BUTTON.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { irisTransition, navTo, sectionHref } from "../lib/sections";
import { flushSync } from "react-dom";
import { loadingWipe } from "../lib/loadWipe";
import { setMenuMuffle } from "../lib/muffle";

const TitleMenu = dynamic(() => import("./TitleMenu"), { ssr: false });

export default function MenuPortal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  const closing = useRef(false);
  // tutup dengan transisi iris dari tengah layar (atau titik tombol); tanpa View Transitions / Motion Reduced = langsung
  const animClose = useRef((pt) => {
    if (closing.current) return;
    closing.current = true;
    irisTransition(() => flushSync(() => setOpen(false)), pt);
  });

  useEffect(() => {
    const onOpen = () => {
      const c = document.documentElement.classList;
      if (c.contains("intro") || c.contains("iris") || c.contains("darkhour") || c.contains("is-admin")) return; // bukan di portofolio aktif / sedang Dark Hour
      closing.current = false;
      setKey((k) => k + 1);
      setOpen(true);
    };
    const onClose = () => animClose.current?.();
    window.addEventListener("p3:open-menu", onOpen);
    window.addEventListener("p3:close-menu", onClose);
    return () => {
      window.removeEventListener("p3:open-menu", onOpen);
      window.removeEventListener("p3:close-menu", onClose);
    };
  }, []);

  // musik apa pun yang sedang diputar terdengar "di bawah air" selama menu terbuka
  useEffect(() => {
    if (!open) return;
    setMenuMuffle(true);
    return () => setMenuMuffle(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const b = document.body.style;
    const prev = b.overflow;
    b.overflow = "hidden";
    return () => {
      b.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  const close = () => setOpen(false);
  const choose = (href, pt) => {
    if (href === "#title") {
      // Return to Title: layar loading ala P3R (cepat), layar judul dipasang di balik tirai
      closing.current = true;
      return loadingWipe(() => {
        flushSync(close);
        window.dispatchEvent(new Event("p3:quit-title"));
      });
    }
    return irisTransition(async () => {
      flushSync(close);
      await navTo(router, sectionHref(href));
    }, pt);
  };
  return (
    <div className="menu-ov" role="dialog" aria-modal="true" aria-label="Menu">
      <TitleMenu key={key} onChoose={choose} onSkip={(pt) => animClose.current(pt)} />
    </div>
  );
}
