"use client";

// Mengingat link terakhir di browser ini. Link kelola tidak pernah disimpan di sini.
import { useMemo, useSyncExternalStore } from "react";

const KUNCI_TAGIHAN = "meuripe:terakhir";
const KUNCI_TONGKRONGAN = "meuripe:tongkrongan";
// Hanya id orang yang linknya sudah disimpan, bukan link atau tokennya.
const KUNCI_TERSIMPAN = "meuripe:kelola-tersimpan";

export type TongkronganTerakhir = { token: string; nama: string };

const pendengar = new Set<() => void>();

function dengarkan(beriTahu: () => void) {
  pendengar.add(beriTahu);
  return () => void pendengar.delete(beriTahu);
}

function simpan(kunci: string, isi: string | null) {
  try {
    if (isi === null) localStorage.removeItem(kunci);
    else localStorage.setItem(kunci, isi);
  } catch {
    // Penyimpanan diblokir: hanya jalan pintas di beranda yang tidak muncul.
  }
  pendengar.forEach((beriTahu) => beriTahu());
}

function ambil(kunci: string): string | null {
  try {
    return localStorage.getItem(kunci);
  } catch {
    return null;
  }
}

const tokenSah = (token: unknown): token is string =>
  typeof token === "string" && /^[A-Za-z0-9_-]{32}$/.test(token);

export function ingatTerakhir(token: string | null): void {
  simpan(KUNCI_TAGIHAN, token);
}

export function ingatTongkrongan({ token, nama }: TongkronganTerakhir): void {
  if (tokenSah(token)) simpan(KUNCI_TONGKRONGAN, JSON.stringify({ token, nama }));
}

/** Hanya menghapus kalau yang diingat masih token ini. */
export function lupakanTongkrongan(token: string): void {
  if (bacaTongkrongan(ambil(KUNCI_TONGKRONGAN))?.token === token) {
    simpan(KUNCI_TONGKRONGAN, null);
  }
}

export function sudahTersimpan(teks: string | null, orangId: string): boolean {
  return (teks ?? "").split(" ").includes(orangId);
}

/** Dipakai untuk berhenti mengingatkan pembayar menyimpan link kelolanya. */
export function tandaiTersimpan(orangId: string, tersimpan: boolean): void {
  const lain = (ambil(KUNCI_TERSIMPAN) ?? "")
    .split(" ")
    .filter((id) => id && id !== orangId);
  simpan(KUNCI_TERSIMPAN, [...lain, ...(tersimpan ? [orangId] : [])].join(" "));
}

/** Di server dianggap sudah, supaya pengingatnya tidak sempat berkedip. */
export function useSudahTersimpan(orangId: string): boolean {
  return useSyncExternalStore(
    dengarkan,
    () => sudahTersimpan(ambil(KUNCI_TERSIMPAN), orangId),
    () => true,
  );
}

export function bacaTongkrongan(teks: string | null): TongkronganTerakhir | null {
  try {
    const isi = JSON.parse(teks ?? "null");
    return tokenSah(isi?.token) && typeof isi.nama === "string"
      ? { token: isi.token, nama: isi.nama }
      : null;
  } catch {
    return null;
  }
}

export function useTerakhir(): string | null {
  const token = useSyncExternalStore(
    dengarkan,
    () => ambil(KUNCI_TAGIHAN),
    () => null,
  );
  return tokenSah(token) ? token : null;
}

export function useTongkronganTerakhir(): TongkronganTerakhir | null {
  const teks = useSyncExternalStore(
    dengarkan,
    () => ambil(KUNCI_TONGKRONGAN),
    () => null,
  );
  return useMemo(() => bacaTongkrongan(teks), [teks]);
}

/**
 * Memeriksa apakah link yang diingat masih berlaku. Hanya jawaban "tidak ada"
 * dari server yang menghapusnya, bukan koneksi yang putus.
 */
export async function periksaTongkrongan(token: string): Promise<boolean> {
  try {
    const respons = await fetch(`/g/${token}/data`, { cache: "no-store" });
    if (respons.status !== 404) return true;
    lupakanTongkrongan(token);
    return false;
  } catch {
    return true;
  }
}
