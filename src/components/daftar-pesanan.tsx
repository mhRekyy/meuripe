"use client";

import { useState, type FormEvent } from "react";
import { idBaru } from "@/lib/id-baru";
import { useToko } from "@/lib/pakai-tagihan";
import type { ItemMenu } from "@/lib/tagihan";
import { BarisMenu } from "./baris-menu";
import { Ikon } from "./ikon";
import { KolomInput, KolomRupiah } from "./kolom-input";
import { Panel } from "./panel";
import { Tombol } from "./tombol";

/** Menu yang bisa ditambah dan dikurangi untuk satu orang. */
export function DaftarPesanan({
  menu,
  orangId,
  isi,
}: {
  menu: ItemMenu[];
  orangId: string;
  isi: Record<string, number>;
}) {
  const [buka, setBuka] = useState(false);
  // Kunci baru setiap panel dibuka, supaya formulirnya mulai kosong.
  const [bukaan, setBukaan] = useState(0);
  const { toko } = useToko();
  const ubah = (menuId: string, beda: number) =>
    toko.kirim({ jenis: "ubah-jumlah", orangId, menuId, beda });

  return (
    <>
      {menu.length === 0 && (
        <p className="mt-6 border-t border-garis pt-4 text-sekunder">
          Menunya masih kosong. Tambah item pertama, nanti yang lain tinggal
          tap.
        </p>
      )}
      <ul className={menu.length > 0 ? "mt-6 border-t border-garis" : ""}>
        {menu.map((item) => (
          <BarisMenu
            key={item.id}
            nama={item.nama}
            harga={item.harga}
            jumlah={isi[item.id] ?? 0}
            onTambah={() => ubah(item.id, 1)}
            onKurang={() => ubah(item.id, -1)}
          />
        ))}
      </ul>
      <button
        type="button"
        className="tekan my-2 flex min-h-tombol items-center gap-2 self-start pr-4 font-semibold"
        onClick={() => {
          setBukaan((n) => n + 1);
          setBuka(true);
        }}
      >
        <Ikon nama="tambah" />
        Tambah item baru
      </button>
      <Panel judul="Item baru" buka={buka} onTutup={() => setBuka(false)}>
        <FormItem
          key={bukaan}
          orangId={orangId}
          onSelesai={() => setBuka(false)}
        />
      </Panel>
    </>
  );
}

function FormItem({
  orangId,
  onSelesai,
}: {
  orangId: string;
  onSelesai: () => void;
}) {
  const { toko } = useToko();
  const [nama, setNama] = useState("");
  const [harga, setHarga] = useState<number | null>(null);
  const [diperiksa, setDiperiksa] = useState(false);
  const namaKosong = nama.trim() === "";

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (namaKosong || harga === null) return setDiperiksa(true);
    toko.kirim({ jenis: "tambah-menu", id: idBaru(), orangId, nama, harga });
    onSelesai();
  }

  return (
    <form onSubmit={kirim} noValidate className="grid gap-5">
      <KolomInput
        label="Nama item"
        placeholder="Roti canai"
        autoComplete="off"
        maxLength={60}
        value={nama}
        onChange={({ target }) => setNama(target.value)}
        error={diperiksa && namaKosong ? "Isi nama itemnya." : undefined}
      />
      <KolomRupiah
        label="Harga satuan"
        placeholder="9.000"
        nilai={harga}
        onNilai={setHarga}
        error={diperiksa && harga === null ? "Isi harganya." : undefined}
      />
      <Tombol type="submit" className="mt-1 w-full">
        Tambah item
      </Tombol>
    </form>
  );
}
