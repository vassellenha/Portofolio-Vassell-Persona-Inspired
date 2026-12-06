import { revalidatePath } from "next/cache";
import { guard } from "../../../../../lib/admin/auth";
import { COLLECTIONS, validate, writeCollection } from "../../../../../lib/admin/store";

// Simpan satu koleksi (profile, heists, confidants, site, playlist) secara utuh.
export async function PUT(req, { params }) {
  const deny = guard(req, { mutate: true });
  if (deny) return deny;
  const { key } = await params;
  if (!COLLECTIONS[key]) return Response.json({ error: "Koleksi tidak dikenal." }, { status: 404 });
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "JSON tidak valid." }, { status: 400 });
  }
  const err = validate(key, body?.value);
  if (err) return Response.json({ error: err }, { status: 422 });
  try {
    const out = await writeCollection(key, body.value);
    if (out.mode === "local") revalidatePath("/", "layout"); // halaman ISR langsung memakai data baru
    return Response.json({ ok: true, ...out });
  } catch (e) {
    return Response.json({ error: e.message || "Gagal menyimpan." }, { status: e.status || 500 });
  }
}
