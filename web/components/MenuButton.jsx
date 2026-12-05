"use client";
// Tombol "Menu" di beranda: membuka lagi menu pembuka gaya P3R (lengkap dengan animasi nyebur air).
// Menu-nya sendiri dipasang di MenuPortal.jsx (root layout) dan mendengarkan event "p3:open-menu".
import T from "./T";
export default function MenuButton({ className = "" }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("p3:open-menu"))} className={className}>
      <span className="inline-block skew-x-12">
        <T k="btn.menu" />
      </span>
    </button>
  );
}
