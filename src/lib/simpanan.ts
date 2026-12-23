"use client";

// Data sementara di tab browser (sessionStorage), sampai ada database.
import { useSyncExternalStore } from "react";
import { simpananAwal, type Simpanan } from "./tagihan";

const KUNCI = "meuripe:v1";
const pendengar = new Set<() => void>();
let data: Simpanan | undefined;

function baca(): Simpanan {
  if (data) return data;
  try {
    const teks = sessionStorage.getItem(KUNCI);
    data = teks ? (JSON.parse(teks) as Simpanan) : simpananAwal;
  } catch {
    data = simpananAwal;
  }
  return data;
}

export function perbarui(ubah: (simpanan: Simpanan) => Simpanan): void {
  data = ubah(baca());
  try {
    sessionStorage.setItem(KUNCI, JSON.stringify(data));
  } catch {
    // Penyimpanan penuh atau diblokir: data tetap ada selama halaman terbuka.
  }
  pendengar.forEach((beriTahu) => beriTahu());
}

function dengarkan(beriTahu: () => void) {
  pendengar.add(beriTahu);
  return () => pendengar.delete(beriTahu);
}

/** `undefined` selama halaman belum aktif di browser. */
export function useSimpanan(): Simpanan | undefined {
  return useSyncExternalStore(dengarkan, baca, () => undefined);
}
