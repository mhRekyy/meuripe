"use client";

import { useTerakhir } from "@/lib/terakhir";
import { TautanTombol } from "./tombol";

/** Muncul di beranda kalau browser ini pernah membuka tagihan. */
export function TautanLanjut() {
  const token = useTerakhir();
  if (!token) return null;
  return (
    <TautanTombol
      href={`/t/${token}`}
      prefetch={false}
      jenis="teks"
      className="mt-2 w-full"
    >
      Lanjutkan tagihan terakhir
    </TautanTombol>
  );
}
