import type { NextRequest } from "next/server";
import { bacaAksesTongkrongan, simpanKelola } from "@/lib/server/cookie";
import { bacaPerintah, jawab, jawabGalat } from "@/lib/server/jawab";
import {
  gantiKelola,
  gantiLinkTongkrongan,
} from "@/lib/server/tongkrongan-db";
import { skemaGantiLink } from "@/lib/server/validasi";

/** Mengganti link yang bocor. Token kelola baru hanya masuk ke cookie. */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/g/[token]/ganti">,
) {
  const { token } = await params;
  const isi = await bacaPerintah(request, skemaGantiLink);
  if ("tolak" in isi) return isi.tolak;
  const akses = bacaAksesTongkrongan(token, request.cookies);
  try {
    if (isi.perintah.jenis === "tongkrongan") {
      return jawab({ token: await gantiLinkTongkrongan(akses) });
    }
    const { orang } = isi.perintah;
    const kelola = await gantiKelola(akses, orang);
    const jawaban = jawab({ token });
    simpanKelola(jawaban.cookies, orang, kelola);
    return jawaban;
  } catch (e) {
    return jawabGalat(e);
  }
}
