"use client";

import type { ReactNode } from "react";
import { formatRupiah } from "@/lib/rupiah";
import { idBaru } from "@/lib/id-baru";
import { useToko } from "@/lib/pakai-tagihan";
import {
  cariKenalan,
  ringkasSaya,
  type DataTeman,
  type RingkasanOrang,
} from "@/lib/tagihan";
import { AngkaRupiah } from "./angka-rupiah";
import { BilahAksi } from "./bilah-aksi";
import { DaftarPesanan } from "./daftar-pesanan";
import { FormNama } from "./form-nama";
import { Ikon } from "./ikon";
import { Tombol } from "./tombol";

/**
 * Layar yang dibuka teman lewat link. Hanya berisi urusan teman itu
 * sendiri: tidak ada selisih, total orang lain, atau kontrol pembayar.
 */
export function LayarTeman({ data }: { data: DataTeman }) {
  const saya = ringkasSaya(data);
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      {saya && data.saya ? (
        <PesananSaya
          key={saya.id}
          saya={saya}
          pembayar={data.pembayar}
          infoBayar={data.infoBayar}
          daftar={
            <DaftarPesanan
              menu={data.menu}
              orangId={saya.id}
              isi={data.saya.isi}
            />
          }
        />
      ) : (
        <PilihNama data={data} />
      )}
    </main>
  );
}

const pilihan =
  "tekan min-h-tombol w-full rounded-tombol border border-garis-input px-4 py-3 text-left font-semibold wrap-anywhere";

function PilihNama({ data: { pembayar, teman, kenalan } }: { data: DataTeman }) {
  const { toko } = useToko();
  const gabung = (id: string, nama: string) =>
    toko.kirim({ jenis: "tambah-orang", id, nama });
  return (
    <div className="pt-8 pb-sisi">
      <h1 className="font-judul text-judul font-bold">Kamu siapa?</h1>
      <p className="mt-2 mb-8 text-sekunder wrap-anywhere">
        {pembayar} sudah bayarin dulu. Isi pesananmu, ya.
      </p>
      {teman.length + kenalan.length > 0 && (
        <ul className="mb-8 grid gap-3" aria-label="Pilih namamu">
          {teman.map(({ id, nama }) => (
            <li key={id}>
              <button
                type="button"
                className={pilihan}
                onClick={() => toko.kirim({ jenis: "pilih-nama", orangId: id })}
              >
                {nama}
              </button>
            </li>
          ))}
          {kenalan.map(({ id, nama }) => (
            <li key={id}>
              <button
                type="button"
                className={pilihan}
                onClick={() => gabung(id, nama)}
              >
                {nama}
              </button>
            </li>
          ))}
        </ul>
      )}
      <FormNama
        terpakai={[pembayar, ...teman.map((t) => t.nama)]}
        label={teman.length + kenalan.length > 0 ? "Namamu belum ada?" : "Namamu"}
        tombol="Isi pesanan"
        onNama={(nama) =>
          gabung(cariKenalan(kenalan, nama)?.id ?? idBaru(), nama)
        }
      />
      <p className="mt-8 border-t border-garis pt-4 text-kecil text-sekunder wrap-anywhere">
        Kamu {pembayar}? Akses mengelola tagihan ada di browser tempat kamu
        membuatnya. Untuk memakainya di sini, buka link kelola yang kamu simpan.
      </p>
    </div>
  );
}

function PesananSaya({
  saya,
  pembayar,
  infoBayar,
  daftar,
}: {
  saya: RingkasanOrang;
  pembayar: string;
  infoBayar: string;
  daftar: ReactNode;
}) {
  const { toko } = useToko();
  return (
    <>
      <header className="pt-8 pb-2">
        <h1 className="font-judul text-judul font-bold wrap-anywhere">
          {saya.nama}, kamu pesan apa?
        </h1>
        <button
          type="button"
          className="tekan mt-1 min-h-sentuh text-kecil font-semibold underline underline-offset-4"
          onClick={() => toko.kirim({ jenis: "pilih-nama", orangId: null })}
        >
          Ganti nama
        </button>
      </header>

      {daftar}

      {infoBayar && (
        <p className="mt-4 mb-6 text-kecil wrap-anywhere">
          <span className="text-sekunder">Ganti ke {pembayar}: </span>
          {infoBayar}
        </p>
      )}

      <BilahAksi className="border-t border-garis">
        <div className="flex items-start justify-between gap-4">
          <p className="pt-1 text-sekunder">Total kamu</p>
          <p className="text-right">
            <span className="font-judul text-judul font-bold tabular-nums">
              <AngkaRupiah nilai={saya.nominal} />
            </span>
            {saya.tambahan > 0 && (
              <span className="block text-kecil text-sekunder">
                termasuk selisih {formatRupiah(saya.tambahan)}
              </span>
            )}
          </p>
        </div>
        <AksiSaya saya={saya} pembayar={pembayar} />
      </BilahAksi>
    </>
  );
}

function AksiSaya({
  saya: { id, status, kekurangan, kelebihan, lewatSaldo },
  pembayar,
}: {
  saya: RingkasanOrang;
  pembayar: string;
}) {
  const { toko } = useToko();
  const kotak = "mt-3 flex min-h-tombol items-center";
  switch (status) {
    case null:
      return (
        <p className={`${kotak} text-sekunder`} role="status">
          Pilih menu yang kamu pesan.
        </p>
      );
    case "belum-bayar":
    case "kurang-bayar":
      return (
        <>
          {status === "kurang-bayar" && (
            <p className="mt-1 text-kecil font-semibold" role="status">
              Kurang bayar {formatRupiah(kekurangan)}
            </p>
          )}
          <Tombol
            className="mt-3 w-full"
            onClick={() =>
              toko.kirim({ jenis: "tandai", orangId: id, nominal: kekurangan })
            }
          >
            Tandai sudah ganti
          </Tombol>
        </>
      );
    case "menunggu-konfirmasi":
      return (
        <div className={`${kotak} justify-between gap-4`}>
          <p className="min-w-0 wrap-anywhere" role="status">
            Menunggu konfirmasi {pembayar}
          </p>
          <button
            type="button"
            className="tekan min-h-sentuh shrink-0 font-semibold underline underline-offset-4"
            onClick={() => toko.kirim({ jenis: "batalkan", orangId: id })}
          >
            Batalkan
          </button>
        </div>
      );
    case "lunas":
      return (
        <p className={`${kotak} gap-2 font-semibold text-lunas`} role="status">
          <Ikon nama="centang" />
          {lewatSaldo > 0 ? "Lunas lewat saldo" : "Lunas"}
          {kelebihan > 0 && `, lebih ${formatRupiah(kelebihan)}`}
        </p>
      );
  }
}
