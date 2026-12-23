import "server-only";
import type { cookies } from "next/headers";
import type { Akses } from "./tagihan-db";
import { hashToken, kelolaValid } from "./token";
import type { AksesTongkrongan } from "./tongkrongan-db";

const AWALAN_KELOLA = "kelola_";
export const COOKIE_SAYA = "saya";

const SATU_TAHUN = 60 * 60 * 24 * 365;

/** Cookie tidak terbaca JavaScript dan hanya dikirim untuk jalur itu. */
export function setelanCookie(jalur: string) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: jalur,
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

/** Berlaku di semua tagihan orang ini, jadi tidak terikat satu alamat. */
export function simpanKelola(cookie: Penulis, orangId: string, kelola: string) {
  cookie.set(`${AWALAN_KELOLA}${orangId}`, kelola, setelanCookie("/"));
}

/** Token aslinya, khusus untuk pemiliknya menyimpan atau berpindah layar. */
export function kelolaMilik(cookie: Pembaca, orangId: string) {
  return cookie.get(`${AWALAN_KELOLA}${orangId}`)?.value;
}

function bacaBukti(cookie: Pembaca): string[] {
  return cookie
    .getAll()
    .filter(({ name }) => name.startsWith(AWALAN_KELOLA))
    .map(({ value }) => value)
    .filter(kelolaValid)
    .map(hashToken);
}

export function bacaAksesTongkrongan(
  token: string,
  cookie: Pembaca,
): AksesTongkrongan {
  return { token, bukti: bacaBukti(cookie) };
}

export function bacaAkses(token: string, cookie: Pembaca): Akses {
  return {
    token,
    bukti: bacaBukti(cookie),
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
