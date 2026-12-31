"use client";

import { useState } from "react";
import { hitungSelisih, hitungStatusBayar, type Tagihan } from "@/lib/hitungan";
import { formatRupiah } from "@/lib/rupiah";
import { AksiKecil } from "../aksi-kecil";
import { AngkaRupiah } from "../angka-rupiah";
import { BarisMenu } from "../baris-menu";
import { BlokSelisih } from "../blok-selisih";
import { Ikon } from "../ikon";
import { Tombol } from "../tombol";
import { Hp } from "./hp";

const TOTAL = 87_000;

// Contoh PRD: Andi 18.000, Citra 15.000, Dimas 22.000. Sisanya diisi pengunjung.
const temanLain = [
  { id: "andi", nama: "Andi", nominal: 18_000, status: "Yang bayarin" },
  { id: "citra", nama: "Citra", nominal: 15_000, status: "Lunas" },
  { id: "dimas", nama: "Dimas", nominal: 22_000, status: "Lunas" },
];

const menu = [
  { nama: "Mie goreng telur", harga: 15_000 },
  { nama: "Kopi susu", harga: 8_000 },
  { nama: "Roti bakar", harga: 9_000 },
];

const awal = { jumlah: menu.map(() => 0), ditandai: 0, dikonfirmasi: 0 };

/** Dua HP yang saling terhubung: tap di HP Budi langsung terlihat di HP Andi. */
export function CobaPatungan() {
  const [data, setData] = useState(awal);
  const { jumlah, ditandai, dikonfirmasi } = data;

  const tagihan: Tagihan = {
    totalDibayar: TOTAL,
    pembayarId: "andi",
    orang: [
      ...temanLain.map(({ id, nominal }) => ({
        id,
        pesanan: [{ harga: nominal, jumlah: 1 }],
      })),
      {
        id: "budi",
        pesanan: menu
          .map(({ harga }, i) => ({ harga, jumlah: jumlah[i] }))
          .filter((item) => item.jumlah > 0),
      },
    ],
  };
  const selisih = hitungSelisih(tagihan);
  // Selisih = total - semua pesanan, jadi pesanan Budi adalah sisanya.
  const lainnya = hitungSelisih({
    ...tagihan,
    orang: tagihan.orang.filter(({ id }) => id !== "budi"),
  });
  const utang = lainnya.nominal - selisih.nominal;
  const { status, kekurangan } = hitungStatusBayar({
    utang,
    ditandai,
    dikonfirmasi,
  });
  const semuaLunas = selisih.tanda === "cocok" && status === "lunas";
  const berubah = data !== awal;

  const ubah = (indeks: number, beda: number) =>
    setData((lama) => ({
      ...lama,
      ditandai: 0,
      jumlah: lama.jumlah.map((n, i) =>
        i === indeks ? Math.min(9, Math.max(0, n + beda)) : n,
      ),
    }));

  const arahan = semuaLunas
    ? "Beres. Nggak ada yang perlu diingat-ingat lagi."
    : selisih.tanda === "perlu-dicek"
      ? "Kebanyakan isi. Kurangi satu, seperti yang bakal diminta Andi."
      : status === "menunggu-konfirmasi"
        ? "Sekarang jadi Andi. Tekan Konfirmasi di HP-nya."
        : utang === 0
          ? "Kamu jadi Budi. Tap pesananmu, lalu lihat kuningnya di HP Andi."
          : selisih.tanda === "belum-diakui"
            ? "Kuningnya menyusut. Masih ada yang belum ngaku, coba tambah lagi."
            : "Pas. Sekarang tekan Tandai sudah ganti di HP Budi.";

  return (
    <div className="grid gap-4 md:grid-cols-3 md:gap-6">
      <div className="md:pt-8">
        <h2 className="font-judul text-judul font-bold text-balance">
          Coba dulu, nggak usah daftar
        </h2>
        <p className="mt-4 md:min-h-24" aria-live="polite">
          {arahan}
        </p>
        <Tombol
          jenis="teks"
          className={`mt-2 px-0! ${berubah ? "" : "invisible"}`}
          onClick={() => setData(awal)}
        >
          Ulangi dari awal
        </Tombol>
      </div>

      <Hp milik="HP Andi, yang bayarin">
        <BlokSelisih
          selisih={selisih}
          totalDibayar={TOTAL}
          semuaLunas={semuaLunas}
        />
        <ul className="mt-4 border-t border-garis" aria-label="Total per orang">
          {/* Di HP hanya baris Budi, supaya blok kuning dan menunya muat selayar. */}
          {temanLain.map((o) => (
            <li
              key={o.id}
              className="hidden justify-between gap-3 border-b border-garis py-2 md:flex"
            >
              <span>
                <span className="block font-semibold">{o.nama}</span>
                <StatusTeks teks={o.status} lunas={o.status === "Lunas"} />
              </span>
              <span className="font-semibold tabular-nums">
                {formatRupiah(o.nominal)}
              </span>
            </li>
          ))}
          <li className="py-2">
            <div className="flex justify-between gap-3">
              <span className="font-semibold">Budi</span>
              <span className="font-semibold tabular-nums">
                <AngkaRupiah nilai={utang} />
              </span>
            </div>
            <div className="flex min-h-sentuh items-center justify-between gap-2">
              <StatusTeks
                lunas={status === "lunas"}
                teks={
                  status === "lunas"
                    ? "Lunas"
                    : status === "menunggu-konfirmasi"
                      ? "Bilang sudah ganti"
                      : status === "kurang-bayar"
                        ? `Kurang ${formatRupiah(kekurangan)}`
                        : status === "belum-bayar"
                          ? "Belum bayar"
                          : "Belum isi pesanan"
                }
              />
              {status === "menunggu-konfirmasi" && (
                <AksiKecil
                  label="Konfirmasi"
                  untuk="Budi"
                  onClick={() =>
                    setData((lama) => ({
                      ...lama,
                      ditandai: 0,
                      dikonfirmasi: lama.dikonfirmasi + lama.ditandai,
                    }))
                  }
                />
              )}
            </div>
          </li>
        </ul>
      </Hp>

      <Hp milik="HP Budi, yang dibayarin">
        <h3 className="font-judul text-judul font-bold">
          Budi, kamu pesan apa?
        </h3>
        <ul className="mt-4 border-t border-garis">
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
        <div className="mt-auto pt-6">
          <p className="flex items-baseline justify-between gap-3">
            <span className="text-sekunder">Total kamu</span>
            <span className="font-judul text-judul font-bold tabular-nums">
              <AngkaRupiah nilai={utang} />
            </span>
          </p>
          <div className="mt-3 flex min-h-tombol items-center">
            {status === "belum-bayar" || status === "kurang-bayar" ? (
              <Tombol
                className="w-full"
                onClick={() =>
                  setData((lama) => ({ ...lama, ditandai: kekurangan }))
                }
              >
                Tandai sudah ganti
              </Tombol>
            ) : (
              <StatusTeks
                lunas={status === "lunas"}
                teks={
                  status === "lunas"
                    ? "Lunas"
                    : status === "menunggu-konfirmasi"
                      ? "Menunggu konfirmasi Andi"
                      : "Pilih menu yang kamu pesan."
                }
              />
            )}
          </div>
        </div>
      </Hp>
    </div>
  );
}

function StatusTeks({ teks, lunas }: { teks: string; lunas: boolean }) {
  return (
    <span
      className={`flex items-center gap-1 text-kecil ${lunas ? "font-medium text-lunas" : "text-sekunder"}`}
    >
      {lunas && <Ikon nama="centang" />}
      {teks}
    </span>
  );
}
