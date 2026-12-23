import "server-only";
import type { cookies } from "next/headers";
import type { Akses } from "./tagihan-db";

export const COOKIE_KELOLA = "kelola";
export const COOKIE_SAYA = "saya";

const SATU_TAHUN = 60 * 60 * 24 * 365;

/** Cookie hanya dikirim untuk alamat tagihan itu dan tidak terbaca JavaScript. */
export function setelanCookie(token: string) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: `/t/${token}`,
    maxAge: SATU_TAHUN,
  } as const;
}

type Pembaca = Pick<Awaited<ReturnType<typeof cookies>>, "get">;

export function bacaAkses(token: string, cookie: Pembaca): Akses {
  return {
    token,
    kelola: cookie.get(COOKIE_KELOLA)?.value,
    sayaId: cookie.get(COOKIE_SAYA)?.value || undefined,
  };
}

/** Alamat yang dibuka pengguna, juga saat server ada di belakang proxy. */
export function asalAlamat(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const skema =
    request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return `${skema}://${host}`;
}
