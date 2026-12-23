"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { gerak } from "@/lib/gerak";
import { idBaru } from "@/lib/id-baru";
import { useToko } from "@/lib/pakai-tagihan";
import { cariKenalan, type DataTagihan, type Ringkasan } from "@/lib/tagihan";
import { AngkaRupiah } from "./angka-rupiah";
import { BilahAksi } from "./bilah-aksi";
import { DaftarPesanan } from "./daftar-pesanan";
import { FormNama } from "./form-nama";
import { Ikon } from "./ikon";
import { Kepala } from "./kepala";
import { Panel } from "./panel";
import { TombolLayar } from "./tombol";

const pil = "tekan min-h-sentuh max-w-full rounded-full px-4 font-medium";

export function IsiPesanan({
  tagihan,
  ringkasan,
  aktifId = tagihan.pembayarId,
}: {
  tagihan: DataTagihan;
  ringkasan: Ringkasan;
  aktifId?: string;
}) {
  const { token, toko } = useToko();
  const [buka, setBuka] = useState(false);
  // Kunci baru setiap panel dibuka, supaya formulirnya mulai kosong.
  const [bukaan, setBukaan] = useState(0);
  // Nama yang baru ditambah bisa ditolak server, jadi kembali ke pembayar.
  const orang =
    ringkasan.orang.find(({ id }) => id === aktifId) ??
    ringkasan.orang.find(({ pembayar }) => pembayar)!;
  const isi = tagihan.orang.find(({ id }) => id === orang.id)!.isi;
  function tambah(id: string, nama: string) {
    toko.kirim({ jenis: "tambah-orang", id, nama });
    toko.pilihOrang(id);
    setBuka(false);
  }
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
              onClick={() => toko.pilihOrang(id)}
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

      <DaftarPesanan menu={tagihan.menu} orangId={orang.id} isi={isi} />

      <BilahAksi className="border-t border-garis">
        <p className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 truncate text-sekunder">
            Pesanan {orang.nama}
          </span>
          <span className="font-judul text-judul font-bold tabular-nums">
            <AngkaRupiah key={orang.id} nilai={totalPesanan} />
          </span>
        </p>
        <TombolLayar
          href={`/t/${token}/ringkasan`}
          className="mt-3 w-full lg:hidden"
        >
          Lihat ringkasan
        </TombolLayar>
      </BilahAksi>

      <Panel judul="Siapa lagi?" buka={buka} onTutup={() => setBuka(false)}>
        {tagihan.kenalan.length > 0 && (
          <div
            className="mb-6 flex flex-wrap gap-2"
            role="group"
            aria-label="Teman tongkrongan"
          >
            {tagihan.kenalan.map(({ id, nama }) => (
              <button
                key={id}
                type="button"
                className={`${pil} truncate border border-garis-input`}
                onClick={() => tambah(id, nama)}
              >
                {nama}
              </button>
            ))}
          </div>
        )}
        <FormNama
          key={bukaan}
          terpakai={tagihan.orang.map((o) => o.nama)}
          label="Nama teman"
          tombol="Tambah nama"
          onNama={(nama) =>
            tambah(cariKenalan(tagihan.kenalan, nama)?.id ?? idBaru(), nama)
          }
        />
      </Panel>
    </>
  );
}
