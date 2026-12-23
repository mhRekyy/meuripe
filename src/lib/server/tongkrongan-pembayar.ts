import "server-only";
import type { NextRequest } from "next/server";
import { bacaAkses, kelolaMilik } from "./cookie";
import { aksesDariKelola, bacaTagihan, type AksesKelola } from "./tagihan-db";

/** Tongkrongan dari satu tagihan, hanya untuk browser milik pembayarnya. */
export async function tongkronganPembayar(
  request: NextRequest,
  token: string,
): Promise<AksesKelola | null> {
  const potret = await bacaTagihan(bacaAkses(token, request.cookies));
  if (potret.peran !== "pembayar") return null;
  return aksesDariKelola(kelolaMilik(request.cookies, potret.data.pembayarId));
}
