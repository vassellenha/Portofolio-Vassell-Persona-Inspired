import { guard } from "../../../../lib/admin/auth";
import { saveUpload } from "../../../../lib/admin/store";

// Unggah gambar proyek (public/uploads), CV (public/cv.pdf), atau lagu (public/music). Maks 4 MB.
export async function POST(req) {
  const deny = guard(req, { mutate: true });
  if (deny) return deny;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") return Response.json({ error: "Tidak ada file." }, { status: 400 });
    const out = await saveUpload(String(form.get("kind") || "image"), file);
    return Response.json({ ok: true, ...out });
  } catch (e) {
    return Response.json({ error: e.message || "Gagal mengunggah." }, { status: e.status || 500 });
  }
}
