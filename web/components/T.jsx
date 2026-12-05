// Teks dwibahasa tanpa kedip: dua versi dirender, CSS (html[data-lang]) menyembunyikan yang tidak aktif.
// Bisa dipakai di Server maupun Client Component.
//   <T k="nav.projects" />            teks dari kamus lib/i18n.js
//   <T id="Proyek" en="Projects" />   teks langsung
//   <L o={item} k="desc" />           field data JSON: item.desc (ID) dan item.en.desc (EN)
import { DICT } from "../lib/i18n";

export default function T({ k, id, en }) {
  const a = k ? DICT.id[k] ?? k : id;
  const b = k ? DICT.en[k] ?? a : en ?? id;
  if (a === b || b == null) return a ?? null;
  return (
    <>
      <span className="i-id">{a}</span>
      <span className="i-en" lang="en">
        {b}
      </span>
    </>
  );
}

export function L({ o, k }) {
  if (!o) return null;
  return <T id={o[k]} en={o.en?.[k] ?? o[k]} />;
}

// Atribut dwibahasa (aria-label, alt, placeholder, title): nilai ID dirender server,
// <LangAttrs/> (GlobalFx) menukar ke EN lewat data-ai / data-ae saat bahasa berubah.
//   <a {...ax("Buka kode", "Open code")} />   <img {...ax("Tampilan", "Preview", "alt")} />
export function ax(idText, enText, attr = "aria-label") {
  return { [attr]: idText, "data-aa": attr, "data-ai": idText, "data-ae": enText ?? idText };
}
