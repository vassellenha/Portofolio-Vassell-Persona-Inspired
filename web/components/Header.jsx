import ThemeToggle from "./ThemeToggle";
import Slash from "./Slash";
import NavLinks from "./NavLinks";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-[#2fd9ff] bg-[#061a44] text-[#eaf2ff]">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <a href="/" data-nav="wipe" aria-label="VEA, kembali ke beranda" className="shrink-0 text-xl">
          <Slash tone="c">VEA</Slash>
        </a>
        <nav aria-label="Navigasi utama" className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
          <NavLinks />
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
