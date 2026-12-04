import { Playground } from "../../components/Sections";

export const metadata = { title: "Playground", description: "Mini-game & alat interaktif bertema Persona.", alternates: { canonical: "/playground" } };

export default function Page() {
  return (
    <main id="main" className="sec-page">
      <Playground />
    </main>
  );
}
