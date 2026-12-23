"use client";

import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { gerak } from "@/lib/gerak";
import { perbarui } from "@/lib/simpanan";
import {
  namaSudahAda,
  pilihOrang,
  tambahMenu,
  tambahOrang,
  ubahJumlah,
  type ItemMenu,
  type Ringkasan,
  type TagihanSementara,
} from "@/lib/tagihan";
import { AngkaRupiah } from "./angka-rupiah";
import { BarisMenu } from "./baris-menu";
import { BilahAksi } from "./bilah-aksi";
import { Ikon } from "./ikon";
import { Kepala } from "./kepala";
import { KolomInput, KolomRupiah } from "./kolom-input";
import { Panel } from "./panel";
import { TautanTombol, Tombol } from "./tombol";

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
  const [panel, setPanel] = useState<"nama" | "item" | null>(null);
  // Kunci baru setiap panel dibuka, supaya formulirnya mulai kosong.
  const [bukaan, setBukaan] = useState(0);
  const orang = ringkasan.orang.find(({ id }) => id === tagihan.orangAktifId)!;
  const isi = tagihan.orang.find(({ id }) => id === orang.id)!.isi;
  const totalPesanan = orang.nominal - orang.tambahan;

  function bukaPanel(nama: "nama" | "item") {
    setBukaan((n) => n + 1);
    setPanel(nama);
  }
  const tutup = () => setPanel(null);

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
          onClick={() => bukaPanel("nama")}
        >
          <Ikon nama="tambah" />
          Tambah nama
        </button>
      </div>

      <ul className="mt-6 border-t border-garis">
        {menu.map((item) => (
          <BarisMenu
            key={item.id}
            nama={item.nama}
            harga={item.harga}
            jumlah={isi[item.id] ?? 0}
            onTambah={() => perbarui((s) => ubahJumlah(s, orang.id, item.id, 1))}
            onKurang={() =>
              perbarui((s) => ubahJumlah(s, orang.id, item.id, -1))
            }
          />
        ))}
      </ul>
      <button
        type="button"
        className="tekan my-2 flex min-h-tombol items-center gap-2 self-start pr-4 font-semibold"
        onClick={() => bukaPanel("item")}
      >
        <Ikon nama="tambah" />
        Tambah item baru
      </button>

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

      <Panel judul="Siapa lagi?" buka={panel === "nama"} onTutup={tutup}>
        <FormNama key={bukaan} tagihan={tagihan} onSelesai={tutup} />
      </Panel>
      <Panel judul="Item baru" buka={panel === "item"} onTutup={tutup}>
        <FormItem key={bukaan} orangId={orang.id} onSelesai={tutup} />
      </Panel>
    </>
  );
}

function FormNama({
  tagihan,
  onSelesai,
}: {
  tagihan: TagihanSementara;
  onSelesai: () => void;
}) {
  const [nama, setNama] = useState("");
  const [error, setError] = useState<string>();

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (nama.trim() === "") return setError("Isi namanya dulu.");
    if (namaSudahAda(tagihan, nama)) {
      return setError(`${nama.trim()} sudah ada. Pakai nama lain.`);
    }
    perbarui((s) => tambahOrang(s, nama));
    onSelesai();
  }

  return (
    <form onSubmit={kirim} noValidate>
      <KolomInput
        label="Nama teman"
        placeholder="Budi"
        autoComplete="off"
        maxLength={60}
        value={nama}
        onChange={({ target }) => {
          setNama(target.value);
          setError(undefined);
        }}
        error={error}
      />
      <Tombol type="submit" className="mt-6 w-full">
        Tambah nama
      </Tombol>
    </form>
  );
}

function FormItem({
  orangId,
  onSelesai,
}: {
  orangId: string;
  onSelesai: () => void;
}) {
  const [nama, setNama] = useState("");
  const [harga, setHarga] = useState<number | null>(null);
  const [diperiksa, setDiperiksa] = useState(false);
  const namaKosong = nama.trim() === "";

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (namaKosong || harga === null) return setDiperiksa(true);
    perbarui((s) => tambahMenu(s, orangId, { nama, harga }));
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
