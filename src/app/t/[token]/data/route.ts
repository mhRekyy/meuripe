import type { NextRequest } from "next/server";
import { bacaAkses, COOKIE_SAYA, setelanCookie } from "@/lib/server/cookie";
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
    const sayaId = hasil?.sayaId || undefined;
    if (sayaId !== akses.sayaId) {
      jawaban.cookies.set(COOKIE_SAYA, sayaId ?? "", {
        ...setelanCookie(`/t/${token}`),
        ...(sayaId ? {} : { maxAge: 0 }),
      });
    }
    return jawaban;
  } catch (e) {
    return jawabGalat(e);
  }
}
