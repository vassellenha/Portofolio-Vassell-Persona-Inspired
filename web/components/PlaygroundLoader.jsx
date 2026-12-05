"use client";
// Membuka game/generator dengan lazy-load (next/dynamic): kodenya baru diunduh saat tile diklik.
import dynamic from "next/dynamic";
import { useState } from "react";
import { playSfx } from "../lib/sfx";
import T from "./T";

const Loading = () => <p className="p-4 text-sm font-black uppercase italic">Loading…</p>;
const CallingCard = dynamic(() => import("./play/CallingCard"), { ssr: false, loading: Loading });
const FishingGame = dynamic(() => import("./play/FishingGame"), { ssr: false, loading: Loading });

const TILES = [
  { id: "card", k: "card", title: "Generator Kartu Pesan", desc: "Tulis pesan, unduh sebagai kartu PNG bergaya Persona.", Comp: CallingCard },
  { id: "game", k: "fish", title: "Mancing", desc: "Kolam pemancingan: jaga penanda di zona merah, tarik, lalu All-Out Attack.", Comp: FishingGame },
];

export default function PlaygroundLoader() {
  const [open, setOpen] = useState(null);
  const active = TILES.find((t) => t.id === open);

  return (
    <div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TILES.map((t) => {
          const on = open === t.id;
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => {
                  setOpen(on ? null : t.id);
                  playSfx("open");
                }}
                aria-expanded={on}
                aria-controls="playground-panel"
                className={`block w-full -skew-x-6 border-[3px] border-fg p-5 text-left shadow-[6px_6px_0_var(--red)] transition-colors duration-100 hover:bg-red hover:text-[#ecf3fe] hover:shadow-[6px_6px_0_var(--fg)] ${
                  on ? "bg-red text-[#ecf3fe]" : "bg-bg"
                }`}
              >
                <span className="block skew-x-6">
                  <span className="block font-display text-xl font-black uppercase italic leading-tight tracking-tighter sm:text-2xl">
                    <T k={`pl.${t.k}`} />
                  </span>
                  <span className="mt-1 block text-sm font-bold">
                    <T k={`pl.${t.k}Desc`} />
                  </span>
                  <span className="mt-3 inline-block text-xs font-black uppercase italic tracking-tighter underline">
                    <T k={on ? "pl.close" : "pl.open"} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div id="playground-panel" className="mt-6">
        {active && (
          <div className="border-[3px] border-fg bg-bg p-4 sm:p-6">
            <active.Comp />
          </div>
        )}
      </div>
    </div>
  );
}
