"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { gerak } from "@/lib/gerak";
import { perbarui } from "@/lib/simpanan";
import {
  pilihOrang,
  tambahOrang,
  type ItemMenu,
  type Ringkasan,
  type TagihanSementara,
} from "@/lib/tagihan";
import { AngkaRupiah } from "./angka-rupiah";
import { BilahAksi } from "./bilah-aksi";
import { DaftarPesanan } from "./daftar-pesanan";
import { FormNama } from "./form-nama";
import { Ikon } from "./ikon";
import { Kepala } from "./kepala";
import { Panel } from "./panel";
import { TautanTombol } from "./tombol";

const pil = "tekan min-h-sentuh max-w-full rounded-full px-4 font-medium";

export function IsiPesanan({
  menu,
  tagihan,
  ringkasan,
}: {
  menu: ItemMenu[];
  tagihan: TagihanSementara;
  ringkasan: Ringkasan;
}) {
  const [buka, setBuka] = useState(false);
  // Kunci baru setiap panel dibuka, supaya formulirnya mulai kosong.
  const [bukaan, setBukaan] = useState(0);
  const orang = ringkasan.orang.find(({ id }) => id === tagihan.orangAktifId)!;
  const isi = tagihan.orang.find(({ id }) => id === orang.id)!.isi;
  const totalPesanan = orang.nominal - orang.tambahan;

  return (
    <>
      <Kepala judul={`${orang.nama} pesan apa?`} kembaliKe="/" />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih nama">
        {tagihan.orang.map(({ id, nama }) => (
          <motion.div
            key={id}
            className="max-w-full"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={gerak.masuk}
          >
            <button
              type="button"
              aria-pressed={id === orang.id}
              className={`${pil} truncate border ${id === orang.id ? "border-teks bg-tekan font-semibold" : "border-garis"}`}
              onClick={() => perbarui((s) => pilihOrang(s, id))}
            >
              {nama}
            </button>
          </motion.div>
        ))}
        <button
          type="button"
          className={`${pil} inline-flex items-center gap-1 pl-2`}
          onClick={() => {
            setBukaan((n) => n + 1);
            setBuka(true);
          }}
        >
          <Ikon nama="tambah" />
          Tambah nama
        </button>
      </div>

      <DaftarPesanan menu={menu} orangId={orang.id} isi={isi} />

      <BilahAksi className="border-t border-garis">
        <p className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 truncate text-sekunder">
            Pesanan {orang.nama}
          </span>
          <span className="font-judul text-judul font-bold tabular-nums">
            <AngkaRupiah key={orang.id} nilai={totalPesanan} />
          </span>
        </p>
        <TautanTombol href="/ringkasan" className="mt-3 w-full lg:hidden">
          Lihat ringkasan
        </TautanTombol>
      </BilahAksi>

      <Panel judul="Siapa lagi?" buka={buka} onTutup={() => setBuka(false)}>
        <FormNama
          key={bukaan}
          tagihan={tagihan}
          label="Nama teman"
          tombol="Tambah nama"
          onNama={(nama) => {
            perbarui((s) => tambahOrang(s, nama));
            setBuka(false);
          }}
        />
      </Panel>
    </>
  );
}
