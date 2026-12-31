"use client";

import { useId, useState } from "react";
import { hitungSaldo } from "@/lib/hitungan";
import { formatRupiah } from "@/lib/rupiah";
import { AngkaRupiah } from "../angka-rupiah";

const nama: Record<string, string> = { andi: "Andi", budi: "Budi" };

/** Dua tagihan dengan pembayar berbeda, dihitung bersih, lalu jadi isi pengingat. */
export function CobaSaldo() {
  const [budi, setBudi] = useState(23_000);
  const [andi, setAndi] = useState(15_000);
  const saldo = hitungSaldo([
    { tagihanId: "malam-ini", dari: "budi", ke: "andi", nominal: budi },
    { tagihanId: "kemarin", dari: "andi", ke: "budi", nominal: andi },
  ])[0];
  const nominal = saldo?.nominal ?? 0;
  const dari = nama[saldo?.dari ?? "budi"];
  const ke = nama[saldo?.ke ?? "andi"];

  return (
    <div className="grid gap-10 md:grid-cols-2 md:gap-16">
      <div className="flex flex-col gap-6">
        <Geser
          label="Malam ini Andi bayarin Budi"
          nilai={budi}
          onNilai={setBudi}
        />
        <Geser
          label="Kemarin Budi bayarin Andi"
          nilai={andi}
          onNilai={setAndi}
        />
      </div>
      <div>
        <p className="font-medium">
          {nominal > 0 ? `${dari} cukup ganti ke ${ke}` : "Impas"}
        </p>
        <p className="mt-2 font-judul text-nominal font-bold tracking-tight tabular-nums">
          <AngkaRupiah nilai={nominal} />
        </p>
        <div className="mt-6 rounded-tombol border border-garis bg-white p-4 text-kecil md:min-h-32">
          {nominal > 0 ? (
            <>
              <p>Halo, ini yang belum lunas ke {ke}:</p>
              <p>
                - {dari}: {formatRupiah(nominal)}
                {budi > 0 && andi > 0 &&
                  ` (sudah dikurangi utang ${ke} ke ${dari})`}
              </p>
              <p className="mt-3 text-sekunder">
                Rincian dan tanda sudah ganti ada di link tongkrongan.
              </p>
            </>
          ) : (
            <p>
              Nggak ada yang perlu ditagih. Andi dan Budi tinggal sama-sama
              setuju, lalu utangnya ditutup.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Geser({
  label,
  nilai,
  onNilai,
}: {
  label: string;
  nilai: number;
  onNilai: (nilai: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">
          {formatRupiah(nilai)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={50_000}
        step={1_000}
        value={nilai}
        aria-valuetext={formatRupiah(nilai)}
        onChange={({ target }) => onNilai(Number(target.value))}
        className="mt-1 h-sentuh w-full cursor-pointer accent-teks"
      />
    </div>
  );
}
