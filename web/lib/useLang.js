"use client";
import { useSyncExternalStore } from "react";
import { getLang, tr } from "./i18n";

function subscribe(cb) {
  window.addEventListener("p3:lang", cb);
  return () => window.removeEventListener("p3:lang", cb);
}

// Bahasa aktif untuk komponen client (atribut, teks yang dihitung). Server = "id".
export function useLang() {
  return useSyncExternalStore(subscribe, getLang, () => "id");
}

// t("kunci") sesuai bahasa aktif
export function useT() {
  const lang = useLang();
  return (key) => tr(key, lang);
}

// x("teks ID", "English text") -> sesuai bahasa aktif (untuk teks yang dihitung di komponen client)
export function useX() {
  const lang = useLang();
  return (id, en) => (lang === "en" ? en ?? id : id);
}
