import ThemeToggle from "./ThemeToggle";
import NavLinks from "./NavLinks";
import Logo from "./Logo";

// Header ikut tema: terang = latar biru es + teks navy, gelap = latar navy + teks putih (lihat --hdr-* di globals.css)
export default function Header() {
  return (
    <header className="site-hdr sticky top-0 z-40 border-b-[3px]">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <a href="/" data-nav="wipe" aria-label="VEA, kembali ke beranda" className="shrink-0">
          <Logo className="block h-[24px] w-auto" />
        </a>
        <nav aria-label="Navigasi utama" className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
          <NavLinks />
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
