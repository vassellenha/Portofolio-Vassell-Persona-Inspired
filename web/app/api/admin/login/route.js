import { cookies } from "next/headers";
import { checkPasskey, createToken, cookieOptions, COOKIE, ipOf, lockedFor, noteFail, noteOk } from "../../../../lib/admin/auth";

export async function POST(req) {
  const ip = ipOf(req);
  const wait = lockedFor(ip);
  if (wait) return Response.json({ error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(wait / 60)} menit.` }, { status: 429 });
  let body = {};
  try {
    body = await req.json();
  } catch {}
  if (!checkPasskey(body.passkey)) {
    noteFail(ip);
    await new Promise((r) => setTimeout(r, 400)); // perlambat tebakan beruntun
    return Response.json({ error: "Passkey salah." }, { status: 401 });
  }
  noteOk(ip);
  (await cookies()).set(COOKIE, createToken(), cookieOptions());
  return Response.json({ ok: true });
}
