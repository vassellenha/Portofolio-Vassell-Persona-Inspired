"use client";
// Calling Card Generator: render <canvas> native -> unduh PNG / share (Web Share API bila tersedia).
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../../lib/sfx";
import { useX, useLang } from "../../lib/useLang";

// Kartu Pesan bergaya layar P3R (desain sendiri): laut malam biru dengan berkas cahaya & gelembung,
// kata latar raksasa "MESSAGE", pita putih miring "TO", isi pesan huruf Lato tebal miring,
// tanggal + fase bulan hari ini di pojok, dan tanda tangan. Tema: Biru atau Dark Hour (hijau).
const HEAD = { id: "PESAN", en: "MESSAGE" };
const DEF_MSG = { id: "Terima kasih sudah berkunjung. Sampai jumpa di Dark Hour.", en: "Thanks for stopping by. See you in the Dark Hour." };

const W = 1000;
const H = 600;
const THEMES = {
  blue: { bg0: "#1a5fe6", bg1: "#0a2a86", bg2: "#030c2c", acc: "#5fe3ff", hi: "#ffffff", ink: "#030c2c", moon: "#ffd84a" },
  dark: { bg0: "#2c8a3c", bg1: "#0b3a16", bg2: "#020a04", acc: "#6dff8f", hi: "#eaffef", ink: "#021006", moon: "#d8ff6a" },
};
const fam = (v, fb) => {
  try {
    return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || fb;
  } catch {
    return fb;
  }
};
function wrap(ctx, text, maxW) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}
function moonLit(ms) {
  const SYN = 29.530588853;
  const age = ((((ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % SYN) + SYN) % SYN;
  return { lit: (1 - Math.cos((2 * Math.PI * age) / SYN)) / 2, wax: age < SYN / 2 };
}

function draw(canvas, name, msg, head, theme, lang) {
  const T = THEMES[theme] ?? THEMES.blue;
  const LATO = fam("--font-lato", "Arial");
  const ANTON = fam("--font-anton", "Impact");
  const ctx = canvas.getContext("2d");
  // laut malam
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, T.bg0);
  g.addColorStop(0.5, T.bg1);
  g.addColorStop(1, T.bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // berkas cahaya
  ctx.save();
  for (const [x0, w0, a] of [[120, 70, 0.16], [420, 40, 0.12], [640, 110, 0.14], [880, 50, 0.1]]) {
    const lg = ctx.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, `rgba(255,255,255,${a})`);
    lg.addColorStop(0.8, "rgba(255,255,255,0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + w0, 0);
    ctx.lineTo(x0 + w0 + 160, H);
    ctx.lineTo(x0 + 160, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // gelembung
  ctx.strokeStyle = "rgba(230,245,255,.55)";
  ctx.lineWidth = 2;
  for (const [bx, by, br] of [[90, 520, 9], [140, 450, 5], [860, 120, 7], [900, 70, 4], [760, 540, 11], [820, 470, 5], [60, 300, 4]]) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();
  }
  // kata latar raksasa
  ctx.save();
  ctx.translate(-20, 230);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.font = `260px ${ANTON}`;
  ctx.fillStyle = "rgba(255,255,255,.08)";
  ctx.fillText(head, 0, 0);
  ctx.restore();
  // garis diagonal
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 420);
  ctx.lineTo(W + 10, 300);
  ctx.stroke();
  // pita TO
  ctx.save();
  ctx.translate(60, 92);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.fillStyle = T.hi;
  ctx.font = `italic 900 40px ${LATO}`;
  const to = `TO: ${(name || "???").toUpperCase().slice(0, 22)}`;
  const tw = ctx.measureText(to).width + 48;
  ctx.fillRect(0, 0, tw, 64);
  ctx.fillStyle = "#ff2f55";
  ctx.fillRect(0, 60, tw, 6);
  ctx.restore();
  ctx.fillStyle = T.ink;
  ctx.font = `italic 900 40px ${LATO}`;
  ctx.fillText(to, 78, 138);
  // label kecil
  ctx.fillStyle = T.acc;
  ctx.font = `italic 900 20px ${LATO}`;
  ctx.fillText(lang === "en" ? "A MESSAGE FOR YOU" : "PESAN UNTUKMU", 66, 72);
  // isi pesan
  ctx.font = `italic 900 46px ${LATO}`;
  const lines = wrap(ctx, msg || "…", 760);
  lines.forEach((l, i) => {
    const y = 236 + i * 64;
    ctx.fillStyle = "rgba(3,12,44,.55)";
    ctx.fillText(l, 84 + 4, y + 4);
    ctx.fillStyle = T.hi;
    ctx.fillText(l, 84, y);
  });
  // tanggal + fase bulan
  const now = new Date();
  const d = now.toLocaleDateString(lang === "en" ? "en-US" : "id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "numeric" });
  const cx = W - 92;
  const cy = 92;
  ctx.fillStyle = T.ink;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = T.hi;
  ctx.lineWidth = 4;
  ctx.stroke();
  const { lit, wax } = moonLit(now.getTime());
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = T.moon;
  ctx.beginPath();
  const rx = Math.abs(1 - 2 * lit) * 32;
  const dir = wax ? 1 : -1;
  ctx.arc(cx, cy, 32, -Math.PI / 2, Math.PI / 2, dir < 0);
  ctx.ellipse(cx, cy, rx, 32, 0, Math.PI / 2, -Math.PI / 2, (lit > 0.5) === (dir > 0));
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = T.hi;
  ctx.textAlign = "right";
  ctx.font = `italic 900 44px ${LATO}`;
  ctx.fillText(d, cx - 56, cy + 14);
  ctx.textAlign = "left";
  // tanda tangan
  ctx.save();
  ctx.translate(W - 470, H - 96);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.fillStyle = T.ink;
  ctx.fillRect(0, 0, 430, 52);
  ctx.restore();
  ctx.fillStyle = T.acc;
  ctx.font = `italic 900 26px ${LATO}`;
  ctx.fillText("— VASSELL ENHA ATTHAYYA", W - 444, H - 61);
}

export default function CallingCard() {
  const x = useX();
  const lang = useLang();
  const canvasRef = useRef(null);
  const [name, setName] = useState("Vassell");
  // null = pengunjung belum mengetik: pakai pesan bawaan bahasa aktif (ikut berganti saat bahasa diganti)
  const [custom, setMsg] = useState(null);
  const msg = custom ?? DEF_MSG[lang] ?? DEF_MSG.id;
  const [note, setNote] = useState("");
  const [theme, setTheme] = useState("blue");
  const [canShare] = useState(() => typeof navigator !== "undefined" && typeof navigator.share === "function");

  // kanvas statis: digambar ulang saat isi / bahasa berubah (tidak ada animasi yang terulang)
  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, name, msg, HEAD[lang] || HEAD.id, theme, lang);
  }, [name, msg, lang, theme]);

  function toBlob() {
    return new Promise((res) => canvasRef.current.toBlob(res, "image/png"));
  }

  async function download() {
    const blob = await toBlob();
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "calling-card.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    playSfx("rankup");
    setNote(x("Kartu diunduh.", "Card downloaded."));
  }

  async function share() {
    const blob = await toBlob();
    if (!blob) return;
    const file = new File([blob], "calling-card.png", { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Calling Card" });
      else await navigator.share({ title: "Calling Card", text: `${name}: ${msg}`, url: location.href });
      setNote(x("Dibagikan.", "Shared."));
    } catch {
      setNote(x("Share dibatalkan.", "Sharing cancelled."));
    }
  }

  return (
    <div className="mc">
      <div className="mc-form">
        <label className="mc-field">
          <span>{x("Untuk", "To")}</span>
          <input value={name} maxLength={22} onChange={(e) => setName(e.target.value)} placeholder={x("Nama", "Name")} />
        </label>
        <label className="mc-field">
          <span>
            {x("Pesan", "Message")} <small>{msg.length}/110</small>
          </span>
          <textarea rows={3} value={msg} maxLength={110} onChange={(e) => setMsg(e.target.value)} placeholder={x("Tulis pesanmu", "Write your message")} />
        </label>
        <div className="mc-theme" role="radiogroup" aria-label={x("Tema kartu", "Card theme")}>
          {[["blue", x("Malam Biru", "Blue Night")], ["dark", "Dark Hour"]].map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={theme === k} className={`mc-chip ${theme === k ? "on" : ""} is-${k}`} onClick={() => { setTheme(k); playSfx("flip"); }}>
              {l}
            </button>
          ))}
        </div>
        <ul className="mc-cmds">
          <li>
            <button type="button" className="mc-cmd" onClick={download} aria-label={x("Unduh kartu sebagai PNG", "Download the card as PNG")}>
              <span>{x("Unduh Kartu", "Download Card")}</span>
              <em>PNG</em>
            </button>
          </li>
          {canShare && (
            <li>
              <button type="button" className="mc-cmd" onClick={share} aria-label={x("Bagikan kartu", "Share the card")}>
                <span>{x("Bagikan", "Share")}</span>
                <em>SHARE</em>
              </button>
            </li>
          )}
        </ul>
        <p role="status" aria-live="polite" className="mc-note">
          {note}
        </p>
      </div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        role="img"
        aria-label={x(`Pratinjau kartu pesan untuk ${name}: ${msg}`, `Message card preview for ${name}: ${msg}`)}
        className="mc-canvas"
      />
    </div>
  );
}
