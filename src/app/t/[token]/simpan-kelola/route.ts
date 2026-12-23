import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { asalAlamat, bacaAkses } from "@/lib/server/cookie";
import { bacaTagihan, GalatTagihan } from "@/lib/server/tagihan-db";
import { linkWhatsApp } from "@/lib/whatsapp";

/**
 * Membuka WhatsApp dengan link kelola, supaya pembayar bisa menyimpannya.
 * Lewat server karena token kelola tidak boleh terbaca JavaScript di halaman.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/simpan-kelola">,
) {
  const { token } = await params;
  const asal = asalAlamat(request);
  const akses = bacaAkses(token, request.cookies);
  let tujuan = new URL(`/t/${encodeURIComponent(token)}`, asal).href;
  try {
    if ((await bacaTagihan(akses)).peran === "pembayar") {
      tujuan = linkWhatsApp(
        `Link kelola tagihan Meuripé. Simpan sendiri, jangan dibagikan: ${asal}/k/${akses.kelola}`,
      );
    }
  } catch (e) {
    if (!(e instanceof GalatTagihan)) throw e;
  }
  const jawaban = NextResponse.redirect(tujuan, 303);
  jawaban.headers.set("Cache-Control", "no-store");
  return jawaban;
}
