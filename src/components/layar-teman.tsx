"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatRupiah } from "@/lib/rupiah";
import { perbarui, useSimpanan } from "@/lib/simpanan";
import {
  batalkanTanda,
  gabungSebagaiTeman,
  pilihTeman,
  ringkas,
  tandaiSudahGanti,
  type RingkasanOrang,
  type TagihanSementara,
} from "@/lib/tagihan";
import { AngkaRupiah } from "./angka-rupiah";
import { BilahAksi } from "./bilah-aksi";
import { DaftarPesanan } from "./daftar-pesanan";
import { FormNama } from "./form-nama";
import { Ikon } from "./ikon";
import { TanpaTagihan } from "./tanpa-tagihan";
import { Tombol } from "./tombol";

/**
 * Layar yang nanti dibuka teman lewat link. Hanya berisi urusan teman itu
 * sendiri: tidak ada selisih, total orang lain, atau kontrol pembayar.
 */
export function LayarTeman() {
  const simpanan = useSimpanan();
  if (!simpanan) return null;
  const ringkasan = ringkas(simpanan);
  const { tagihan, menu } = simpanan;
  if (!tagihan || !ringkasan) return <TanpaTagihan />;

  const pembayar = ringkasan.orang.find((o) => o.pembayar)!;
  const teman = ringkasan.orang.filter((o) => !o.pembayar);
  const saya = teman.find(({ id }) => id === tagihan.temanAktifId);

  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi">
      {/* Hanya untuk pratinjau, sampai link per tagihan tersedia. */}
      <div className="flex items-center justify-between gap-4 border-b border-garis py-2 text-kecil">
        <p className="text-sekunder">Pratinjau layar teman</p>
        <Link
          href="/ringkasan"
          className="tekan flex min-h-sentuh items-center font-semibold underline underline-offset-4"
        >
          Tutup pratinjau
        </Link>
      </div>

      {saya ? (
        <PesananSaya
          key={saya.id}
          saya={saya}
          pembayar={pembayar.nama}
          infoBayar={tagihan.infoBayar}
          daftar={
            <DaftarPesanan
              menu={menu}
              orangId={saya.id}
              isi={tagihan.orang.find(({ id }) => id === saya.id)!.isi}
            />
          }
        />
      ) : (
        <PilihNama tagihan={tagihan} teman={teman} pembayar={pembayar.nama} />
      )}
    </main>
  );
}

function PilihNama({
  tagihan,
  teman,
  pembayar,
}: {
  tagihan: TagihanSementara;
  teman: RingkasanOrang[];
  pembayar: string;
}) {
  return (
    <div className="pt-8 pb-sisi">
      <h1 className="font-judul text-judul font-bold">Kamu siapa?</h1>
      <p className="mt-2 mb-8 text-sekunder wrap-anywhere">
        {pembayar} sudah bayarin dulu. Isi pesananmu, ya.
      </p>
      {teman.length > 0 && (
        <ul className="mb-8 grid gap-3" aria-label="Pilih namamu">
          {teman.map(({ id, nama }) => (
            <li key={id}>
              <button
                type="button"
                className="tekan min-h-tombol w-full rounded-tombol border border-garis-input px-4 py-3 text-left font-semibold wrap-anywhere"
                onClick={() => perbarui((s) => pilihTeman(s, id))}
              >
                {nama}
              </button>
            </li>
          ))}
        </ul>
      )}
      <FormNama
        tagihan={tagihan}
        label={teman.length > 0 ? "Namamu belum ada?" : "Namamu"}
        tombol="Isi pesanan"
        onNama={(nama) => perbarui((s) => gabungSebagaiTeman(s, nama))}
      />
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
  return (
    <>
      <header className="pt-8 pb-2">
        <h1 className="font-judul text-judul font-bold wrap-anywhere">
          {saya.nama}, kamu pesan apa?
        </h1>
        <button
          type="button"
          className="tekan mt-1 min-h-sentuh text-kecil font-semibold underline underline-offset-4"
          onClick={() => perbarui((s) => pilihTeman(s, undefined))}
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
  saya: { id, status, kekurangan, kelebihan },
  pembayar,
}: {
  saya: RingkasanOrang;
  pembayar: string;
}) {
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
            onClick={() => perbarui((s) => tandaiSudahGanti(s, id))}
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
            onClick={() => perbarui((s) => batalkanTanda(s, id))}
          >
            Batalkan
          </button>
        </div>
      );
    case "lunas":
      return (
        <p className={`${kotak} gap-2 font-semibold text-lunas`} role="status">
          <Ikon nama="centang" />
          Lunas
          {kelebihan > 0 && `, lebih ${formatRupiah(kelebihan)}`}
        </p>
      );
  }
}
