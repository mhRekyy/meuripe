"use client";

import type { Selisih } from "@/lib/hitungan";
import { formatRupiah } from "@/lib/rupiah";
import { AngkaRupiah } from "./angka-rupiah";
import { Ikon } from "./ikon";

/** Tinggi kuning terkecil, supaya nominal selalu berada di atas kuning. */
const TINGGI_MINIMAL = 0.66;

/** Memakai akar supaya perubahan tetap terlihat saat selisih tinggal sedikit. */
function tinggiKuning(selisih: Selisih, totalDibayar: number): number {
  if (selisih.tanda !== "belum-diakui") return 0;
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
  const { nominal, tanda } = selisih;
  const pas = tanda === "cocok" || penyelesaian !== undefined;
  const lebih = tanda === "perlu-dicek";
  const besar = Math.abs(nominal);
  const panjang = formatRupiah(besar).length;

  return (
    <div
      role="status"
      className="@container relative h-48 overflow-hidden rounded-tombol border border-garis"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-t-tombol bg-belum-beres transition-transform duration-(--durasi-blok) ease-keluar motion-reduce:transition-none"
        style={{
          transform: `translateY(${(1 - (pas ? 0 : tinggiKuning(selisih, totalDibayar))) * 100}%)`,
        }}
      />
      <div
        aria-hidden={pas}
        className={`absolute inset-0 flex flex-col justify-end p-sisi transition-opacity duration-(--durasi-tekan) ${pas ? "opacity-0" : ""}`}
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
        className={`absolute inset-0 flex flex-col justify-end p-sisi transition-[opacity,transform] ease-keluar motion-reduce:translate-y-0 motion-reduce:duration-(--durasi-tekan) ${pas ? "duration-(--durasi-pas)" : "translate-y-2 opacity-0 duration-(--durasi-tekan)"}`}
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
    </div>
  );
}
