import { expect, test } from "vitest";
import { ringkas, terapkan, type DataTagihan, type Perintah, type Potret } from "./tagihan";
import { buatToko, type Jawaban } from "./toko-tagihan";

const tunggu = () => new Promise((selesai) => setTimeout(selesai, 0));

const awal: DataTagihan = {
  totalDibayar: 50_000,
  infoBayar: "",
  pembayarId: "a",
  orang: [{ id: "a", nama: "Andi", isi: {}, ditandai: 0, dikonfirmasi: 0, lewatSaldo: 0 }],
  menu: [{ id: "kopi", nama: "Kopi", harga: 5_000 }],
  cara: null,
  kenalan: [],
};

/** Server tiruan yang baru menjawab saat diminta. */
function siapkan() {
  let data = awal;
  let versi = 1;
  const potret = (): Potret => ({ versi, kanal: "k", peran: "pembayar", data });
  const diterima: Perintah[] = [];
  const menunggu: ((jawaban?: Jawaban) => void)[] = [];
  let pembacaan = 0;
  const toko = buatToko(potret(), {
    baca: async () => {
      pembacaan++;
      return { hasil: "ada", potret: potret() };
    },
    kirim: (perintah) =>
      new Promise((jawab) => {
        diterima.push(perintah);
        menunggu.push((paksa) => {
          if (paksa) return jawab(paksa);
          data = terapkan(data, perintah);
          versi++;
          jawab({ hasil: "ada", potret: potret() });
        });
      }),
  });
  return {
    toko,
    diterima,
    pembacaan: () => pembacaan,
    jawab: async (paksa?: Jawaban) => {
      menunggu.shift()!(paksa);
      await tunggu();
    },
    /** Perubahan dari layar lain. */
    orangLain: (perintah: Perintah) => {
      data = terapkan(data, perintah);
      return ++versi;
    },
    nominal: () => {
      const p = toko.ambil().potret;
      return p?.peran === "pembayar" ? ringkas(p.data).orang[0].nominal : null;
    },
  };
}

const tap = (beda: number): Perintah => ({
  jenis: "ubah-jumlah",
  orangId: "a",
  menuId: "kopi",
  beda,
});

test("tap cepat langsung terlihat dan digabung tanpa ada yang hilang", async () => {
  const u = siapkan();
  for (let i = 0; i < 10; i++) u.toko.kirim(tap(1));
  expect(u.nominal()).toBe(50_000);

  await u.jawab();
  expect(u.nominal()).toBe(50_000);
  await u.jawab();
  expect(u.diterima).toEqual([tap(1), tap(9)]);
  expect(u.nominal()).toBe(50_000);
});

test("tambah lalu kurang tidak digabung, supaya batas 0 tetap benar", async () => {
  const u = siapkan();
  u.toko.kirim(tap(1));
  u.toko.kirim(tap(-1));
  u.toko.kirim(tap(1));
  for (let i = 0; i < 3; i++) await u.jawab();
  expect(u.diterima).toEqual([tap(1), tap(-1), tap(1)]);
  expect(u.nominal()).toBe(5_000);
});

test("perubahan orang lain digabung dengan tap yang masih dikirim", async () => {
  const u = siapkan();
  u.toko.kirim(tap(1));
  u.toko.sinyal(u.orangLain(tap(2)));
  expect(u.pembacaan()).toBe(0);
  await u.jawab();
  expect(u.nominal()).toBe(15_000);
});

test("sinyal memuat data baru, sinyal lama diabaikan", async () => {
  const u = siapkan();
  u.toko.sinyal(u.orangLain(tap(3)));
  await tunggu();
  expect(u.nominal()).toBe(15_000);
  u.toko.sinyal(2);
  await tunggu();
  expect(u.pembacaan()).toBe(1);
});

test("gagal terkirim: layar kembali ke isi server dan pesannya muncul", async () => {
  const u = siapkan();
  u.toko.kirim(tap(1));
  u.toko.kirim(tap(1));
  await u.jawab({ hasil: "galat", kode: "gagal" });
  expect(u.nominal()).toBe(0);
  expect(u.toko.ambil().galat).toMatch(/Belum tersimpan/);

  u.toko.kirim(tap(1));
  expect(u.toko.ambil().galat).toBeUndefined();
  await u.jawab();
  expect(u.nominal()).toBe(5_000);
});

test("tagihan dihapus: isinya hilang dari layar", async () => {
  const u = siapkan();
  u.toko.kirim({ jenis: "hapus" });
  await u.jawab({ hasil: "tidak-ada" });
  expect(u.toko.ambil().potret).toBeNull();
});

test("tap dua kali pada konfirmasi hanya dikirim sekali", async () => {
  const u = siapkan();
  const konfirmasi: Perintah = { jenis: "konfirmasi", orangId: "a", nominal: 1 };
  u.toko.kirim(konfirmasi);
  u.toko.kirim(konfirmasi);
  await u.jawab();
  expect(u.diterima).toEqual([konfirmasi]);
});
