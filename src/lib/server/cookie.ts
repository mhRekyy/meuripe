import "server-only";
import type { cookies } from "next/headers";
import type { Akses, AksesKelola } from "./tagihan-db";
import { hashToken, tokenValid } from "./token";
import type { AksesTongkrongan } from "./tongkrongan-db";

export const COOKIE_KELOLA = "kelola";
export const COOKIE_SAYA = "saya";

const SATU_TAHUN = 60 * 60 * 24 * 365;

/** Cookie hanya dikirim untuk alamat itu dan tidak terbaca JavaScript. */
export function setelanCookie(token: string, jalur: "t" | "g" = "t") {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: `/${jalur}/${token}`,
    maxAge: SATU_TAHUN,
  } as const;
}

type Pembaca = Pick<Awaited<ReturnType<typeof cookies>>, "get" | "getAll">;

type Penulis = {
  set: (
    nama: string,
    nilai: string,
    setelan: ReturnType<typeof setelanCookie>,
  ) => unknown;
};

/**
 * Menyimpan akses kelola di dua alamat: tagihannya, dan tongkrongannya sebagai
 * bukti bahwa browser ini milik pembayar itu.
 */
export function simpanKelola(
  cookie: Penulis,
  kelola: string,
  { token, tongkrongan, pembayarId }: AksesKelola,
) {
  cookie.set(COOKIE_KELOLA, kelola, setelanCookie(token));
  cookie.set(
    `${COOKIE_KELOLA}_${pembayarId}`,
    kelola,
    setelanCookie(tongkrongan, "g"),
  );
}

export function bacaAksesTongkrongan(
  token: string,
  cookie: Pembaca,
): AksesTongkrongan {
  return {
    token,
    bukti: cookie
      .getAll()
      .filter(({ name }) => name.startsWith(`${COOKIE_KELOLA}_`))
      .map(({ value }) => value)
      .filter(tokenValid)
      .map(hashToken),
  };
}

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
