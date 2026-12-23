import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  asalAlamat,
  COOKIE_KELOLA,
  setelanCookie,
} from "@/lib/server/cookie";
import { tokenDariKelola } from "@/lib/server/tagihan-db";

/**
 * Menukar link kelola dengan cookie, lalu pindah ke link teman. Alamat yang
 * terlihat di browser jadi aman kalau tidak sengaja disalin ke grup.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/k/[token]">,
) {
  const { token: kelola } = await params;
  const token = await tokenDariKelola(kelola);
  // Tagihan yang tidak ada memakai layar yang sama dengan link salah.
  const tujuan = new URL(`/t/${token ?? "tidak-ada"}`, asalAlamat(request));
  const jawaban = NextResponse.redirect(tujuan, 303);
  jawaban.headers.set("Cache-Control", "no-store");
  if (token) jawaban.cookies.set(COOKIE_KELOLA, kelola, setelanCookie(token));
  return jawaban;
}
