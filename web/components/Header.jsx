"use client";
import ThemeToggle from "./ThemeToggle";
import NavLinks from "./NavLinks";
import Logo from "./Logo";
import LangSwitch from "./LangSwitch";
import { useT } from "../lib/useLang";

// Logo VEA = tombol Home. Header ikut tema: terang = latar biru es + teks navy, gelap = latar navy + teks putih (lihat --hdr-* di globals.css)
export default function Header() {
  const t = useT();
  return (
    <header className="site-hdr sticky top-0 z-40 border-b-[3px]">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-4">
        <a href="/" data-nav="wipe" aria-label={t("nav.logo")} className="shrink-0 py-2 transition-opacity hover:opacity-80">
          <Logo className="block h-[20px] w-auto sm:h-[22px]" />
        </a>
        <nav aria-label={t("nav.main")} className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
          <NavLinks />
        </nav>
        <LangSwitch className="lang-hdr" />
        <ThemeToggle />
      </div>
    </header>
  );
}
