"use client";
// Pita pengumuman kecil di bawah header (diatur dari panel admin: SISTEM > Pengumuman).
// Gaya P3R: pil "INFO" + teks miring, bisa ditutup (diingat selama sesi untuk teks yang sama).
import { useEffect, useState } from "react";
import { useX } from "../lib/useLang";

export default function Announce({ cfg }) {
  const x = useX();
  const text = x(cfg.text || cfg.en, cfg.en || cfg.text);
  const id = `vea:ann:${(cfg.text || "") + (cfg.en || "")}`.slice(0, 120);
  const [hide, setHide] = useState(true);
  useEffect(() => {
    let off = false;
    try {
      off = sessionStorage.getItem(id) === "1";
    } catch {}
    setHide(off); // eslint-disable-line react-hooks/set-state-in-effect
  }, [id]);
  if (hide || !text) return null;
  const close = () => {
    setHide(true);
    try {
      sessionStorage.setItem(id, "1");
    } catch {}
  };
  return (
    <div className="vea-ann" role="status">
      <span className="vea-ann-tag">INFO</span>
      {cfg.link ? (
        <a href={cfg.link} target={/^https?:/.test(cfg.link) ? "_blank" : undefined} rel="noreferrer">
          {text}
        </a>
      ) : (
        <span>{text}</span>
      )}
      <button type="button" onClick={close} aria-label={x("Tutup pengumuman", "Close announcement")}>
        ✕
      </button>
    </div>
  );
}
