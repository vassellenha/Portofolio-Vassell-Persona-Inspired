"use client";
// Ikon diganti murni lewat CSS (dark:) -> tanpa state, tanpa hydration mismatch. Sinkron dengan Settings (lib/prefs).
import { IconMoon, IconSun } from "./Icons";
import { isDark, setTheme } from "../lib/prefs";
import { useT } from "../lib/useLang";

export default function ThemeToggle() {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => setTheme(!isDark())}
      aria-label={t("theme.toggle")}
      title={t("theme.toggle")}
      className="grid h-11 w-11 shrink-0 -skew-x-12 place-items-center bg-[#2fd9ff] text-[#061a44] transition-colors duration-100 hover:bg-[#eaf2ff]"
    >
      <span className="skew-x-12">
        <IconSun className="hidden dark:block" />
        <IconMoon className="block dark:hidden" />
      </span>
    </button>
  );
}
