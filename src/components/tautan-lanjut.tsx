"use client";

import { useSimpanan } from "@/lib/simpanan";
import { TautanTombol } from "./tombol";

/** Muncul di beranda kalau masih ada tagihan di tab ini. */
export function TautanLanjut() {
  if (!useSimpanan()?.tagihan) return null;
  return (
    <TautanTombol href="/ringkasan" jenis="teks" className="mt-2 w-full">
      Lanjutkan tagihan terakhir
    </TautanTombol>
  );
}
