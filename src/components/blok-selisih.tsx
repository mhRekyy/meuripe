"use client";

import { motion, useReducedMotion } from "motion/react";
import { gerak } from "@/lib/gerak";
import type { Selisih } from "@/lib/hitungan";
import { formatRupiah } from "@/lib/rupiah";
import { AngkaRupiah } from "./angka-rupiah";
import { Ikon } from "./ikon";

/** Tinggi kuning terkecil, supaya nominal selalu berada di atas kuning. */
const TINGGI_MINIMAL = 0.66;

/** Memakai akar supaya perubahan tetap terlihat saat selisih tinggal sedikit. */
/** Tinggi blok selama masih ada kuning. Selain itu mengikuti isinya. */
const TINGGI_BLOK = 192;

function tinggiKuning(selisih: Selisih, totalDibayar: number): number {
  const sisa = Math.sqrt(selisih.nominal / totalDibayar);
  return TINGGI_MINIMAL + (1 - TINGGI_MINIMAL) * sisa;
}

export function BlokSelisih({
  selisih,
  totalDibayar,
  penyelesaian,
  semuaLunas = false,
}: {
  selisih: Selisih;
  totalDibayar: number;
  /** Keterangan kalau selisih sudah diselesaikan, misalnya "Rp9.000 dibagi rata". */
  penyelesaian?: string;
  semuaLunas?: boolean;
}) {
  const kurangiGerak = useReducedMotion();
  const { nominal, tanda } = selisih;
  const pas = tanda === "cocok" || penyelesaian !== undefined;
  const lebih = tanda === "perlu-dicek";
  const adaKuning = !pas && !lebih;
  const besar = Math.abs(nominal);
  const panjang = formatRupiah(besar).length;

  return (
    <motion.div
      role="status"
      className="@container relative shrink-0 overflow-hidden rounded-tombol border border-garis"
      initial={false}
      animate={{ height: adaKuning ? TINGGI_BLOK : "auto" }}
      transition={kurangiGerak ? { duration: 0 } : gerak.blok}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-t-tombol bg-belum-beres transition-transform duration-(--durasi-blok) ease-keluar motion-reduce:transition-none"
        style={{
          transform: adaKuning
            ? `translateY(${(1 - tinggiKuning(selisih, totalDibayar)) * 100}%)`
            : "translateY(105%)",
        }}
      />
      <div
        aria-hidden={pas}
        className={`flex flex-col justify-end p-sisi transition-opacity duration-(--durasi-tekan) ${lebih ? "relative" : "absolute inset-0"} ${pas ? "opacity-0" : ""}`}
      >
        <p
          className={`font-judul text-nominal font-bold tracking-tight whitespace-nowrap tabular-nums ${lebih ? "text-error" : ""}`}
          style={{
            fontSize: `min(var(--text-nominal), calc((100cqi - 2.5rem) / ${panjang * 0.6}))`,
          }}
        >
          <AngkaRupiah nilai={pas ? 0 : besar} />
        </p>
        <p className="mt-3 font-medium">
          {lebih ? "kelebihan isi, cek lagi pesanannya" : "belum ada yang ngaku"}
        </p>
      </div>
      <div
        aria-hidden={!pas}
        className={`${pas ? "relative" : "absolute inset-x-0 bottom-0"} p-sisi transition-[opacity,transform] ease-keluar motion-reduce:translate-y-0 motion-reduce:duration-(--durasi-tekan) ${pas ? "duration-(--durasi-pas)" : "translate-y-2 opacity-0 duration-(--durasi-tekan)"}`}
      >
        <p className="font-judul text-judul font-bold text-balance">
          {semuaLunas
            ? "Beres, semua sudah lunas"
            : penyelesaian
              ? "Selisih sudah dibereskan"
              : "Pas, semua sudah diakui"}
        </p>
        <p className="mt-3 flex items-center gap-2 font-medium wrap-anywhere text-lunas">
          <Ikon nama="centang" />
          {penyelesaian ?? "Selisih Rp0"}
        </p>
      </div>
    </motion.div>
  );
}
