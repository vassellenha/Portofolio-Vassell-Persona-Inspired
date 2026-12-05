"use client";
// Menu cepat P3R, dibuka dari tombol Menu / tombol M. HANYA di portofolio yang sedang aktif:
// tidak bisa dibuka saat layar judul, start menu, transisi, atau opening (html.intro / html.iris).
// Esc, M, atau Tutup menutupnya tanpa pindah halaman (konteks sebelumnya dipulihkan).
// Memilih item pindah lewat transisi iris; Return to Title ("p3:quit-title", lihat Intro.jsx) kembali ke PRESS ANY BUTTON.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { irisTransition, navTo, sectionHref } from "../lib/sections";
import { flushSync } from "react-dom";

const TitleMenu = dynamic(() => import("./TitleMenu"), { ssr: false });

export default function MenuPortal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);

  useEffect(() => {
    const onOpen = () => {
      const c = document.documentElement.classList;
      if (c.contains("intro") || c.contains("iris")) return; // bukan di portofolio aktif
      setKey((k) => k + 1);
      setOpen(true);
    };
    const onClose = () => setOpen(false);
    window.addEventListener("p3:open-menu", onOpen);
    window.addEventListener("p3:close-menu", onClose);
    return () => {
      window.removeEventListener("p3:open-menu", onOpen);
      window.removeEventListener("p3:close-menu", onClose);
    };
  }, []);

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
      close();
      window.dispatchEvent(new Event("p3:quit-title"));
      return;
    }
    return irisTransition(async () => {
      flushSync(close);
      await navTo(router, sectionHref(href));
    }, pt);
  };
  return (
    <div className="menu-ov" role="dialog" aria-modal="true" aria-label="Menu">
      <TitleMenu key={key} onChoose={choose} onSkip={close} />
    </div>
  );
}
