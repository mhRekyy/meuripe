"use client";

import { useState } from "react";
import { BarisMenu } from "@/components/baris-menu";
import { BlokSelisih } from "@/components/blok-selisih";
import { KolomInput, KolomRupiah } from "@/components/kolom-input";
import { hitungSelisih, type Tagihan } from "@/lib/hitungan";

const menu = [
  { nama: "Air mineral", harga: 3_000 },
  { nama: "Roti bakar", harga: 9_000 },
  {
    nama: "Mie goreng spesial telur dadar pakai sambal ijo dan kerupuk",
    harga: 18_000,
  },
];

export function CobaInput() {
  const [nama, setNama] = useState("");
  const [total, setTotal] = useState<number | null>(87_000);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <KolomInput
        label="Siapa yang bayarin?"
        placeholder="Andi"
        value={nama}
        onChange={({ target }) => setNama(target.value)}
      />
      <KolomRupiah label="Total dibayar" nilai={total} onNilai={setTotal} />
      <KolomInput
        label="Nama teman"
        defaultValue="Budi"
        error="Budi sudah ada. Pakai nama lain."
      />
    </div>
  );
}

export function CobaSelisih() {
  const [jumlah, setJumlah] = useState(() => menu.map(() => 0));
  const ubah = (indeks: number, beda: number) =>
    setJumlah((lama) =>
      lama.map((n, i) => (i === indeks ? Math.max(0, n + beda) : n)),
    );

  // Contoh PRD: Rp78.000 sudah diisi, sisanya diakui lewat menu di bawah.
  const tagihan: Tagihan = {
    totalDibayar: 87_000,
    pembayarId: "andi",
    orang: [
      { id: "andi", pesanan: [{ harga: 78_000, jumlah: 1 }] },
      {
        id: "budi",
        pesanan: menu
          .map(({ harga }, i) => ({ harga, jumlah: jumlah[i] }))
          .filter((item) => item.jumlah > 0),
      },
    ],
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-10">
      <ul className="order-2 md:order-1">
        {menu.map((item, i) => (
          <BarisMenu
            key={item.nama}
            {...item}
            jumlah={jumlah[i]}
            onTambah={() => ubah(i, 1)}
            onKurang={() => ubah(i, -1)}
          />
        ))}
      </ul>
      <div className="order-1 md:order-2">
        <BlokSelisih
          selisih={hitungSelisih(tagihan)}
          totalDibayar={tagihan.totalDibayar}
        />
      </div>
    </div>
  );
}
