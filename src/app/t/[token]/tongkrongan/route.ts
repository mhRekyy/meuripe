import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { asalAlamat } from "@/lib/server/cookie";
import { GalatTagihan } from "@/lib/server/tagihan-db";
import { tongkronganPembayar } from "@/lib/server/tongkrongan-pembayar";

/**
 * Dari tagihan ke tongkrongannya, khusus pembayar. Link teman tidak boleh
 * membocorkan link tongkrongan, jadi alamatnya hanya diberikan lewat sini.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/tongkrongan">,
) {
  const { token } = await params;
  let jalur = `/t/${encodeURIComponent(token)}`;
  try {
    const akses = await tongkronganPembayar(request, token);
    const buat = request.nextUrl.searchParams.get("ke") === "buat";
    if (akses) jalur = `/g/${akses.tongkrongan}${buat ? "/buat" : ""}`;
  } catch (e) {
    if (!(e instanceof GalatTagihan)) throw e;
  }
  const jawaban = NextResponse.redirect(new URL(jalur, asalAlamat(request)), 303);
  jawaban.headers.set("Cache-Control", "no-store");
  return jawaban;
}
