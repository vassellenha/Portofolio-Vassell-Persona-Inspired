"use client";
// Menu P3R yang dibuka lagi dari tombol "Menu" di beranda (event "p3:open-menu").
// Tampil di atas halaman dengan animasi nyebur air yang sama seperti saat pertama masuk.
// Memilih item langsung membawa ke section-nya; musik Jukebox tidak diubah.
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
      if (document.documentElement.classList.contains("intro")) return; // menu pembuka masih tampil
      setKey((k) => k + 1);
      setOpen(true);
    };
    const onClose = () => setOpen(false);
    const onKey = (e) => e.key === "Escape" && document.querySelector(".menu-ov") && setOpen(false);
    window.addEventListener("p3:open-menu", onOpen);
    window.addEventListener("p3:close-menu", onClose);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("p3:open-menu", onOpen);
      window.removeEventListener("p3:close-menu", onClose);
      window.removeEventListener("keydown", onKey);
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
    if (href === "#opening") {
      close();
      window.dispatchEvent(new Event("p3:play-opening"));
      return;
    }
    return irisTransition(async () => {
      flushSync(close);
      await navTo(router, sectionHref(href));
    }, pt);
  };
  return (
    <div className="menu-ov" role="dialog" aria-modal="true" aria-label="Menu">
      <TitleMenu key={key} reopen onChoose={choose} onSkip={close} />
    </div>
  );
}
