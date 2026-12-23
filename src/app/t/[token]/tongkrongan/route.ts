import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { asalAlamat, bacaAkses, simpanKelola } from "@/lib/server/cookie";
import { aksesDariKelola } from "@/lib/server/tagihan-db";

/**
 * Dari tagihan ke tongkrongannya, khusus pembayar. Link teman tidak boleh
 * membocorkan link tongkrongan, jadi alamatnya hanya diberikan lewat sini.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/tongkrongan">,
) {
  const { token } = await params;
  const { kelola } = bacaAkses(token, request.cookies);
  const akses = await aksesDariKelola(kelola);
  const sah = akses?.token === token;
  const buat = request.nextUrl.searchParams.get("ke") === "buat";
  const jalur = sah
    ? `/g/${akses.tongkrongan}${buat ? "/buat" : ""}`
    : `/t/${encodeURIComponent(token)}`;
  const jawaban = NextResponse.redirect(new URL(jalur, asalAlamat(request)), 303);
  jawaban.headers.set("Cache-Control", "no-store");
  if (sah && kelola) simpanKelola(jawaban.cookies, kelola, akses);
  return jawaban;
}
