import { expect, test } from "vitest";
import {
  susunTongkrongan,
  type IsiTongkrongan,
  type TagihanTongkrongan,
} from "./tongkrongan";

const orang = [
  { id: "andi", nama: "Andi" },
  { id: "budi", nama: "Budi" },
];

/** Satu tagihan berisi satu item yang dipesan satu teman. */
function tagihan(
  id: string,
  pembayarId: string,
  temanId: string,
  harga: number,
): TagihanTongkrongan {
  const kosong = { isi: {}, ditandai: 0, dikonfirmasi: 0, lewatSaldo: 0 };
  return {
    id,
    token: `token-${id}`,
    dibuat: "2026-12-23T10:00:00Z",
    totalDibayar: harga,
    infoBayar: "",
    pembayarId,
    orang: [
      { id: pembayarId, nama: pembayarId, ...kosong },
      { id: temanId, nama: temanId, ...kosong, isi: { m: 1 } },
    ],
    menu: [{ id: "m", nama: "Mie", harga }],
    cara: null,
    kenalan: [],
  };
}

const contoh = (): IsiTongkrongan => ({
  nama: "Tongkrongan Andi",
  orang,
  tagihan: [
    tagihan("t1", "andi", "budi", 23_000),
    tagihan("t2", "budi", "andi", 15_000),
  ],
  pelunasan: [],
});

const rincian = [
  { tagihanId: "t1", dari: "budi", ke: "andi", nominal: 23_000 },
  { tagihanId: "t2", dari: "andi", ke: "budi", nominal: 15_000 },
];
const tanda = {
  id: "p1",
  dari: "budi",
  ke: "andi",
  nominal: 8_000,
  rincian,
  dikonfirmasi: null,
};

test("saldo dihitung dari sisa utang di semua tagihan", () => {
  const { saldo, tagihan } = susunTongkrongan(contoh(), ["andi"]);
  expect(saldo).toEqual([
    {
      dari: "budi",
      ke: "andi",
      nominal: 8_000,
      rincian,
      menungguId: null,
      tandaBasi: false,
      terhalang: false,
      sayaPenerima: true,
    },
  ]);
  expect(tagihan.map((t) => t.status)).toEqual(["belum-lunas", "belum-lunas"]);
});

test("yang sudah dikonfirmasi di tagihan tidak dihitung lagi", () => {
  const isi = contoh();
  isi.tagihan[0].orang[1].dikonfirmasi = 23_000;
  expect(susunTongkrongan(isi, []).saldo).toMatchObject([
    { dari: "andi", ke: "budi", nominal: 15_000, sayaPenerima: false },
  ]);
});

test("tanda hanya berlaku selama saldonya persis sama", () => {
  const isi = { ...contoh(), pelunasan: [tanda] };
  expect(susunTongkrongan(isi, []).saldo[0]).toMatchObject({
    menungguId: "p1",
    tandaBasi: false,
  });

  // Nominal bersihnya sama, tetapi asalnya berbeda.
  isi.tagihan[0].menu[0].harga = 24_000;
  isi.tagihan[1].menu[0].harga = 16_000;
  expect(susunTongkrongan(isi, []).saldo[0]).toMatchObject({
    nominal: 8_000,
    menungguId: null,
    tandaBasi: true,
  });
});

test("pembayaran tagihan yang belum dikonfirmasi menahan pelunasan saldo", () => {
  const isi = contoh();
  isi.tagihan[1].orang[1].ditandai = 15_000;
  expect(susunTongkrongan(isi, []).saldo[0].terhalang).toBe(true);
});

test("sesudah lunas lewat saldo, tagihan lunas dan rinciannya tersimpan", () => {
  const isi = contoh();
  isi.tagihan[0].orang[1].lewatSaldo = 23_000;
  isi.tagihan[1].orang[1].lewatSaldo = 15_000;
  const lunas = { ...tanda, dikonfirmasi: "2026-12-23T12:00:00Z" };
  const data = susunTongkrongan({ ...isi, pelunasan: [lunas] }, []);
  expect(data.saldo).toEqual([]);
  expect(data.lunas).toEqual([lunas]);
  expect(data.tagihan.map((t) => t.status)).toEqual(["lunas", "lunas"]);

  // Pesanan bertambah sesudahnya: hanya kekurangannya yang jadi utang.
  isi.tagihan[0].menu[0].harga = 25_000;
  expect(susunTongkrongan(isi, []).saldo).toMatchObject([
    { dari: "budi", ke: "andi", nominal: 2_000 },
  ]);
});
