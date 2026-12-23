import type { NextRequest } from "next/server";
import {
  bacaAkses,
  COOKIE_KELOLA,
  COOKIE_SAYA,
  setelanCookie,
} from "@/lib/server/cookie";
import { bacaPerintah, jawab, jawabGalat } from "@/lib/server/jawab";
import { bacaTagihan, jalankan } from "@/lib/server/tagihan-db";
import { skemaPerintah } from "@/lib/server/validasi";

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/data">,
) {
  const { token } = await params;
  try {
    return jawab(await bacaTagihan(bacaAkses(token, request.cookies)));
  } catch (e) {
    return jawabGalat(e);
  }
}

export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/data">,
) {
  const { token } = await params;
  const isi = await bacaPerintah(request, skemaPerintah);
  if ("tolak" in isi) return isi.tolak;

  const akses = bacaAkses(token, request.cookies);
  try {
    const hasil = await jalankan(akses, isi.perintah);
    const jawaban = jawab(hasil?.potret ?? { terhapus: true });
    const setelan = setelanCookie(token);
    if (!hasil) {
      jawaban.cookies.set(COOKIE_KELOLA, "", { ...setelan, maxAge: 0 });
      jawaban.cookies.set(COOKIE_SAYA, "", { ...setelan, maxAge: 0 });
    } else if ((hasil.sayaId || undefined) !== akses.sayaId) {
      jawaban.cookies.set(COOKIE_SAYA, hasil.sayaId ?? "", {
        ...setelan,
        ...(hasil.sayaId ? {} : { maxAge: 0 }),
      });
    }
    return jawaban;
  } catch (e) {
    return jawabGalat(e);
  }
}
