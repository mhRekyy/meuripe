import { describe, expect, test } from "vitest";
import {
  hitungBagianPesanan,
  hitungSaldo,
  hitungSelisih,
  hitungStatusBayar,
  hitungTotalPesanan,
  hitungUtang,
  selesaikanSelisih,
  type Bagian,
  type CaraPenyelesaian,
  type Tagihan,
} from "./hitungan";

const contohPrd: Tagihan = {
  totalDibayar: 87_000,
  pembayarId: "andi",
  orang: [
    { id: "andi", pesanan: [{ harga: 18_000, jumlah: 1 }] },
    { id: "budi", pesanan: [{ harga: 23_000, jumlah: 1 }] },
    { id: "citra", pesanan: [{ harga: 15_000, jumlah: 1 }] },
    { id: "dimas", pesanan: [{ harga: 22_000, jumlah: 1 }] },
  ],
};

function tagihanKosong(totalDibayar: number, jumlahOrang: number): Tagihan {
  return {
    totalDibayar,
    pembayarId: "orang-0",
    orang: Array.from({ length: jumlahOrang }, (_, i) => ({
      id: `orang-${i}`,
      pesanan: [],
    })),
  };
}

function bagianSelesai(tagihan: Tagihan, cara: CaraPenyelesaian): Bagian[] {
  const hasil = selesaikanSelisih(tagihan, cara);
  if (hasil.status !== "selesai") throw new Error("Seharusnya selesai");
  return hasil.bagian;
}

const jumlahkan = (bagian: Bagian[]) =>
  bagian.reduce((total, { nominal }) => total + nominal, 0);

const uangTidakValid = [
  -1,
  1_000.5,
  NaN,
  Infinity,
  Number.MAX_SAFE_INTEGER + 1,
];

describe("total pesanan per orang", () => {
  test("menjumlahkan harga x jumlah", () => {
    expect(
      hitungTotalPesanan([
        { harga: 5_000, jumlah: 2 },
        { harga: 13_000, jumlah: 1 },
      ]),
    ).toBe(23_000);
  });

  test("belum ada pesanan berarti 0, dan item gratis boleh", () => {
    expect(hitungTotalPesanan([])).toBe(0);
    expect(hitungTotalPesanan([{ harga: 0, jumlah: 1 }])).toBe(0);
  });

  test.each(uangTidakValid)("menolak harga %s", (harga) => {
    expect(() => hitungTotalPesanan([{ harga, jumlah: 1 }])).toThrow(
      RangeError,
    );
  });

  test.each([0, -1, 1.5, NaN])("menolak jumlah item %s", (jumlah) => {
    expect(() => hitungTotalPesanan([{ harga: 5_000, jumlah }])).toThrow(
      RangeError,
    );
  });

  test("menolak hasil yang terlalu besar untuk dihitung tepat", () => {
    expect(() =>
      hitungTotalPesanan([{ harga: Number.MAX_SAFE_INTEGER, jumlah: 2 }]),
    ).toThrow(RangeError);
  });
});

describe("selisih", () => {
  test("contoh PRD: Rp9.000 belum diakui", () => {
    expect(hitungSelisih(contohPrd)).toEqual({
      nominal: 9_000,
      tanda: "belum-diakui",
    });
  });

  test("belum ada pesanan: seluruh total belum diakui", () => {
    expect(hitungSelisih(tagihanKosong(87_000, 4))).toEqual({
      nominal: 87_000,
      tanda: "belum-diakui",
    });
  });

  test("total sama dengan pesanan: cocok", () => {
    expect(hitungSelisih({ ...contohPrd, totalDibayar: 78_000 })).toEqual({
      nominal: 0,
      tanda: "cocok",
    });
  });

  test("kelebihan isi: perlu dicek", () => {
    expect(hitungSelisih({ ...contohPrd, totalDibayar: 70_000 })).toEqual({
      nominal: -8_000,
      tanda: "perlu-dicek",
    });
  });

  test.each(uangTidakValid)("menolak total dibayar %s", (totalDibayar) => {
    expect(() => hitungSelisih({ ...contohPrd, totalDibayar })).toThrow(
      RangeError,
    );
  });

  test("menolak pembayar yang tidak ada di tagihan", () => {
    expect(() => hitungSelisih({ ...contohPrd, pembayarId: "eko" })).toThrow(
      RangeError,
    );
  });

  test("menolak orang ganda", () => {
    expect(() =>
      hitungSelisih({
        ...contohPrd,
        orang: [...contohPrd.orang, { id: "budi", pesanan: [] }],
      }),
    ).toThrow(RangeError);
  });
});

describe("utang ke pembayar", () => {
  test("contoh PRD: pembayar tidak ikut berutang, selisih belum dibagi", () => {
    expect(hitungUtang(hitungBagianPesanan(contohPrd), "andi")).toEqual([
      { orangId: "budi", nominal: 23_000 },
      { orangId: "citra", nominal: 15_000 },
      { orangId: "dimas", nominal: 22_000 },
    ]);
  });

  test("menolak pembayar yang tidak ada di daftar bagian", () => {
    expect(() => hitungUtang(hitungBagianPesanan(contohPrd), "eko")).toThrow(
      RangeError,
    );
  });

  test.each(uangTidakValid)("menolak bagian %s", (nominal) => {
    expect(() =>
      hitungUtang(
        [
          { orangId: "andi", nominal: 0 },
          { orangId: "budi", nominal },
        ],
        "andi",
      ),
    ).toThrow(RangeError);
  });
});

describe("menyelesaikan selisih", () => {
  test.each<[string, CaraPenyelesaian, number[]]>([
    [
      "ditanggung pembayar",
      { cara: "ditanggung-pembayar" },
      [27_000, 23_000, 15_000, 22_000],
    ],
    ["dibagi rata", { cara: "dibagi-rata" }, [20_250, 25_250, 17_250, 24_250]],
    [
      "dibebankan ke Dimas",
      { cara: "dibebankan", orangId: "dimas" },
      [18_000, 23_000, 15_000, 31_000],
    ],
  ])("contoh PRD: %s", (_nama, cara, nominal) => {
    const bagian = bagianSelesai(contohPrd, cara);

    expect(bagian.map((b) => b.nominal)).toEqual(nominal);
    expect(jumlahkan(bagian)).toBe(87_000);
  });

  test("Rp10.000 dibagi 3: sisa pembulatan ditanggung pembayar", () => {
    const tagihan = { ...tagihanKosong(10_000, 3), pembayarId: "orang-1" };
    const bagian = bagianSelesai(tagihan, { cara: "dibagi-rata" });

    expect(bagian.map((b) => b.nominal)).toEqual([3_333, 3_334, 3_333]);
    expect(jumlahkan(bagian)).toBe(10_000);
  });

  test("bagi rata tidak pernah menghilangkan rupiah", () => {
    for (let jumlahOrang = 1; jumlahOrang <= 12; jumlahOrang++) {
      for (const total of [1, 2, 7, 999, 10_000, 87_001, 1_234_567]) {
        const bagian = bagianSelesai(tagihanKosong(total, jumlahOrang), {
          cara: "dibagi-rata",
        });
        expect(jumlahkan(bagian)).toBe(total);
        expect(bagian.every((b) => Number.isInteger(b.nominal))).toBe(true);
      }
    }
  });

  test("selisih 0: bagian sama dengan pesanan", () => {
    const cocok = { ...contohPrd, totalDibayar: 78_000 };

    expect(bagianSelesai(cocok, { cara: "dibagi-rata" })).toEqual(
      hitungBagianPesanan(cocok),
    );
  });

  test.each<CaraPenyelesaian>([
    { cara: "ditanggung-pembayar" },
    { cara: "dibagi-rata" },
    { cara: "dibebankan", orangId: "budi" },
  ])("kelebihan isi tidak diselesaikan otomatis: $cara", (cara) => {
    expect(
      selesaikanSelisih({ ...contohPrd, totalDibayar: 70_000 }, cara),
    ).toEqual({ status: "perlu-dicek", selisih: -8_000 });
  });

  test("menolak membebankan ke orang yang tidak ada", () => {
    expect(() =>
      selesaikanSelisih(contohPrd, { cara: "dibebankan", orangId: "eko" }),
    ).toThrow(RangeError);
  });

  test("tidak mengubah data tagihan asli", () => {
    const sebelum = structuredClone(contohPrd);
    selesaikanSelisih(contohPrd, { cara: "dibagi-rata" });
    expect(contohPrd).toEqual(sebelum);
  });
});

describe("status bayar", () => {
  test.each([
    ["belum bayar", 23_000, 0, 0, "belum-bayar", 23_000, 0],
    ["sudah ditandai", 23_000, 23_000, 0, "menunggu-konfirmasi", 23_000, 0],
    ["sudah dikonfirmasi", 23_000, 0, 23_000, "lunas", 0, 0],
    ["pesanan bertambah setelah lunas", 28_000, 0, 23_000, "kurang-bayar", 5_000, 0],
    ["kekurangan sudah ditandai", 28_000, 5_000, 23_000, "menunggu-konfirmasi", 5_000, 0],
    ["pesanan bertambah saat menunggu", 28_000, 23_000, 0, "menunggu-konfirmasi", 28_000, 0],
    ["pesanan berkurang setelah lunas", 20_000, 0, 23_000, "lunas", 0, 3_000],
    ["semua pesanan dihapus setelah lunas", 0, 0, 23_000, "lunas", 0, 23_000],
    ["tidak punya utang", 0, 0, 0, null, 0, 0],
  ])(
    "%s",
    (_nama, utang, ditandai, dikonfirmasi, status, kekurangan, kelebihan) => {
      expect(hitungStatusBayar({ utang, ditandai, dikonfirmasi })).toEqual({
        status,
        kekurangan,
        kelebihan,
      });
    },
  );

  test("Budi menambah pesanan setelah lunas: kurang bayar Rp5.000", () => {
    const setelahTambah: Tagihan = {
      ...contohPrd,
      orang: contohPrd.orang.map((orang) =>
        orang.id === "budi"
          ? {
              ...orang,
              pesanan: [...orang.pesanan, { harga: 5_000, jumlah: 1 }],
            }
          : orang,
      ),
    };
    const utangBudi = hitungUtang(
      hitungBagianPesanan(setelahTambah),
      "andi",
    ).find(({ orangId }) => orangId === "budi")!;

    expect(
      hitungStatusBayar({
        utang: utangBudi.nominal,
        ditandai: 0,
        dikonfirmasi: 23_000,
      }),
    ).toEqual({ status: "kurang-bayar", kekurangan: 5_000, kelebihan: 0 });
  });

  test.each(uangTidakValid)("menolak nominal %s", (salah) => {
    const benar = { utang: 1_000, ditandai: 0, dikonfirmasi: 0 };
    for (const kolom of ["utang", "ditandai", "dikonfirmasi"]) {
      expect(() => hitungStatusBayar({ ...benar, [kolom]: salah })).toThrow(
        RangeError,
      );
    }
  });
});

describe("saldo tongkrongan", () => {
  const budiKeAndi = { tagihanId: "t1", dari: "budi", ke: "andi", nominal: 23_000 };
  const andiKeBudi = { tagihanId: "t2", dari: "andi", ke: "budi", nominal: 15_000 };

  test("contoh wajib: 23.000 dan 15.000 menjadi Budi berutang 8.000 ke Andi", () => {
    const hasil = [
      { dari: "budi", ke: "andi", nominal: 8_000, rincian: [budiKeAndi, andiKeBudi] },
    ];
    expect(hitungSaldo([budiKeAndi, andiKeBudi])).toEqual(hasil);
    // Urutan tagihan tidak mengubah siapa yang berutang.
    expect(hitungSaldo([andiKeBudi, budiKeAndi])).toMatchObject([
      { dari: "budi", ke: "andi", nominal: 8_000 },
    ]);
  });

  test("beberapa tagihan dijumlahkan, dan tiap pasangan dihitung terpisah", () => {
    const saldo = hitungSaldo([
      budiKeAndi,
      andiKeBudi,
      { tagihanId: "t3", dari: "budi", ke: "andi", nominal: 1_000 },
      { tagihanId: "t1", dari: "citra", ke: "andi", nominal: 5_000 },
      { tagihanId: "t2", dari: "citra", ke: "budi", nominal: 7_000 },
    ]);
    expect(saldo.map(({ dari, ke, nominal }) => [dari, ke, nominal])).toEqual([
      ["budi", "andi", 9_000],
      ["citra", "andi", 5_000],
      ["citra", "budi", 7_000],
    ]);
  });

  test("impas tetap punya rincian, dan utang Rp0 diabaikan", () => {
    const [saldo] = hitungSaldo([budiKeAndi, { ...andiKeBudi, nominal: 23_000 }]);
    expect(saldo.nominal).toBe(0);
    expect(saldo.rincian).toHaveLength(2);
    expect(hitungSaldo([{ ...budiKeAndi, nominal: 0 }])).toEqual([]);
    expect(hitungSaldo([])).toEqual([]);
  });

  test("data asal tidak diubah, nominal rusak dan utang ke diri sendiri ditolak", () => {
    const utang = [budiKeAndi, andiKeBudi].map((u) => Object.freeze({ ...u }));
    hitungSaldo(Object.freeze(utang) as typeof utang);
    for (const nominal of [-1, 0.5, NaN]) {
      expect(() => hitungSaldo([{ ...budiKeAndi, nominal }])).toThrow(RangeError);
    }
    expect(() => hitungSaldo([{ ...budiKeAndi, ke: "budi" }])).toThrow(RangeError);
  });
});
