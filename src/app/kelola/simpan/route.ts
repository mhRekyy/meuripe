import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { asalAlamat, kelolaMilik } from "@/lib/server/cookie";
import { pesanSimpanKelola } from "@/lib/server/pesan-kelola";
import { aksesDariKelola } from "@/lib/server/tagihan-db";
import { linkWhatsApp } from "@/lib/whatsapp";

/**
 * Membuka WhatsApp dengan link kelola milik browser ini, untuk dikirim ke diri
 * sendiri. Lewat server karena tokennya tidak boleh terbaca JavaScript.
 */
export async function GET(request: NextRequest) {
  const asal = asalAlamat(request);
  const orang = request.nextUrl.searchParams.get("orang") ?? "";
  const kelola = kelolaMilik(request.cookies, orang);
  const akses = await aksesDariKelola(kelola);
  const tujuan =
    kelola && akses
      ? linkWhatsApp(pesanSimpanKelola(asal, kelola, akses))
      : `${asal}/kelola`;
  const jawaban = NextResponse.redirect(tujuan, 303);
  jawaban.headers.set("Cache-Control", "no-store");
  return jawaban;
}
