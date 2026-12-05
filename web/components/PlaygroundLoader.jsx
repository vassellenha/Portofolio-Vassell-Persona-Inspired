"use client";
// Membuka game/generator dengan lazy-load (next/dynamic): kodenya baru diunduh saat tile diklik.
import dynamic from "next/dynamic";
import { useState } from "react";
import { playSfx } from "../lib/sfx";
import T from "./T";

const Loading = () => <p className="p-4 text-sm font-black uppercase italic">Loading…</p>;
const CallingCard = dynamic(() => import("./play/CallingCard"), { ssr: false, loading: Loading });
const ShuffleTime = dynamic(() => import("./play/ShuffleTime"), { ssr: false, loading: Loading });
const PopQuiz = dynamic(() => import("./play/PopQuiz"), { ssr: false, loading: Loading });

const TILES = [
  { id: "shuffle", k: "shuffle", no: "I", Comp: ShuffleTime },
  { id: "quiz", k: "quiz", no: "II", Comp: PopQuiz },
  { id: "card", k: "card", no: "III", Comp: CallingCard },
];

export default function PlaygroundLoader() {
  const [open, setOpen] = useState(null);
  const active = TILES.find((t) => t.id === open);

  return (
    <div>
      <ul className="pgx-tiles">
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
                className={`pgx-tile ${on ? "on" : ""}`}
              >
                <span className="pgx-no">{t.no}</span>
                <span className="pgx-name">
                  <T k={`pl.${t.k}`} />
                </span>
                <span className="pgx-desc">
                  <T k={`pl.${t.k}Desc`} />
                </span>
                <em className="pgx-tag">
                  <T k={on ? "pl.close" : "pl.open"} />
                </em>
              </button>
            </li>
          );
        })}
      </ul>

      <div id="playground-panel" className="mt-6">
        {active && (
          <div className="pgx-panel">
            <active.Comp />
          </div>
        )}
      </div>
    </div>
  );
}
