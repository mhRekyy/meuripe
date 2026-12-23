"use client";

import { useEffect, useRef, useState } from "react";
import { formatRupiah } from "@/lib/rupiah";

const DURASI_MS = 200; // sama dengan --durasi-angka

/** Nominal yang bergerak singkat ke nilai baru. Bisa disela kapan saja. */
export function AngkaRupiah({ nilai }: { nilai: number }) {
  const [tampil, setTampil] = useState(nilai);
  const terakhir = useRef(nilai);

  useEffect(() => {
    const awal = terakhir.current;
    if (awal === nilai) return;
    const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mulai = performance.now();
    let bingkai = requestAnimationFrame(function langkah(waktu) {
      const maju = kurangiGerak
        ? 1
        : Math.min(1, Math.max(0, (waktu - mulai) / DURASI_MS));
      terakhir.current = Math.round(
        awal + (nilai - awal) * (1 - (1 - maju) ** 3),
      );
      setTampil(terakhir.current);
      if (maju < 1) bingkai = requestAnimationFrame(langkah);
    });
    return () => cancelAnimationFrame(bingkai);
  }, [nilai]);

  return (
    <>
      <span aria-hidden="true">{formatRupiah(tampil)}</span>
      <span className="sr-only">{formatRupiah(nilai)}</span>
    </>
  );
}
