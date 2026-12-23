import { expect, test } from "vitest";
import {
  namaSudahAda,
  ringkas,
  ringkasSaya,
  terapkan,
  terapkanTeman,
  untukTeman,
  type DataTagihan,
  type ItemMenu,
} from "./tagihan";

const [andi, budi, citra, dimas] = [1, 2, 3, 4].map((n) => `orang-${n}`);

const menu: ItemMenu[] = [
  { id: "menu-1", nama: "Kopi hitam", harga: 5_000 },
  { id: "menu-2", nama: "Kopi sanger", harga: 12_000 },
  { id: "menu-3", nama: "Teh tarik", harga: 10_000 },
  { id: "menu-4", nama: "Mie Aceh", harga: 18_000 },
  { id: "menu-5", nama: "Roti bakar", harga: 9_000 },
];

const idMenu = (nama: string) => menu.find((item) => item.nama === nama)!.id;

const tagihanKosong = (totalDibayar: number): DataTagihan => ({
  totalDibayar,
  infoBayar: "BCA 123",
  pembayarId: andi,
  orang: [{ id: andi, nama: "Andi", isi: {}, ditandai: 0, dikonfirmasi: 0, lewatSaldo: 0 }],
  menu,
  cara: null,
  kenalan: [],
});

const tambahOrang = (s: DataTagihan, id: string, nama: string) =>
  terapkan(s, { jenis: "tambah-orang", id, nama });
const ubahJumlah = (s: DataTagihan, orangId: string, menuId: string, beda: number) =>
  terapkan(s, { jenis: "ubah-jumlah", orangId, menuId, beda });
const tambahMenu = (s: DataTagihan, orangId: string, item: Omit<ItemMenu, "id">) =>
  terapkan(s, { jenis: "tambah-menu", id: "menu-baru", orangId, ...item });
const pilihCara = (s: DataTagihan, cara: NonNullable<DataTagihan["cara"]>) =>
  terapkan(s, { jenis: "pilih-cara", cara });
const tandaiSudahGanti = (s: DataTagihan, orangId: string) =>
  terapkan(s, { jenis: "tandai", orangId, nominal: orang(s, orangId).kekurangan });
const batalkanTanda = (s: DataTagihan, orangId: string) =>
  terapkan(s, { jenis: "batalkan", orangId });
const konfirmasiBayar = (s: DataTagihan, orangId: string) =>
  terapkan(s, {
    jenis: "konfirmasi",
    orangId,
    nominal: s.orang.find(({ id }) => id === orangId)!.ditandai,
  });

/** Contoh PRD: 18.000 + 23.000 + 15.000 + 22.000 dari total 87.000. */
function contohPrd(): DataTagihan {
  let s = tagihanKosong(87_000);
  s = tambahOrang(s, budi, " Budi ");
  s = tambahOrang(s, citra, "Citra");
  s = tambahOrang(s, dimas, "Dimas");
  const pesanan: [string, string][] = [
    [andi, "Mie Aceh"],
    [budi, "Mie Aceh"],
    [budi, "Kopi hitam"],
    [citra, "Teh tarik"],
    [citra, "Kopi hitam"],
    [dimas, "Kopi sanger"],
    [dimas, "Teh tarik"],
  ];
  for (const [orang, menu] of pesanan) s = ubahJumlah(s, orang, idMenu(menu), 1);
  return s;
}

const lihat = (s: DataTagihan) => ringkas(s);
const orang = (s: DataTagihan, id: string) =>
  lihat(s).orang.find((o) => o.id === id)!;

test("contoh PRD: nominal tiap orang dan selisih 9.000", () => {
  const hasil = lihat(contohPrd());

  expect(hasil.orang.map((o) => [o.nama, o.nominal, o.status])).toEqual([
    ["Andi", 18_000, null],
    ["Budi", 23_000, "belum-bayar"],
    ["Citra", 15_000, "belum-bayar"],
    ["Dimas", 22_000, "belum-bayar"],
  ]);
  expect(hasil.selisih.nominal).toBe(9_000);
  expect(hasil.beres).toBe(false);
});

test("jumlah item tetap di antara 0 dan 99", () => {
  let s = contohPrd();
  for (let i = 0; i < 150; i++) s = ubahJumlah(s, budi, idMenu("Roti bakar"), 1);
  expect(orang(s, budi).pesanan.at(-1)?.jumlah).toBe(99);
  for (let i = 0; i < 150; i++) {
    s = ubahJumlah(s, budi, idMenu("Roti bakar"), -1);
  }
  expect(orang(s, budi).nominal).toBe(23_000);
  expect(orang(s, budi).pesanan).toHaveLength(2);
});

test("item baru langsung dipesan satu", () => {
  const s = tambahMenu(contohPrd(), dimas, { nama: "Roti canai", harga: 9_000 });
  expect(orang(s, dimas).nominal).toBe(31_000);
  expect(lihat(s).selisih.tanda).toBe("cocok");
  expect(lihat(s).beres).toBe(true);
});

test("nama yang sama dikenali walau beda huruf besar dan spasi", () => {
  expect(namaSudahAda(["Andi", "Budi Santoso"], " budi  santoso ")).toBe(true);
  expect(namaSudahAda(["Andi", "Budi Santoso"], "Budi")).toBe(false);
});

test("selisih dibebankan ke satu orang, lalu dihitung ulang saat berubah", () => {
  let s = pilihCara(contohPrd(), { cara: "dibebankan", orangId: dimas });
  expect(orang(s, dimas)).toMatchObject({ nominal: 31_000, tambahan: 9_000 });
  expect(lihat(s).beres).toBe(true);

  s = ubahJumlah(s, budi, idMenu("Kopi hitam"), 1);
  expect(orang(s, dimas)).toMatchObject({ nominal: 26_000, tambahan: 4_000 });
});

test("kelebihan isi: cara penyelesaian tidak dipakai", () => {
  let s = pilihCara(contohPrd(), { cara: "dibagi-rata" });
  s = ubahJumlah(s, budi, idMenu("Mie Aceh"), 1);
  expect(lihat(s).selisih.tanda).toBe("perlu-dicek");
  expect(lihat(s).beres).toBe(false);
  expect(orang(s, citra)).toMatchObject({ nominal: 15_000, tambahan: 0 });
});

test("tandai, batalkan, konfirmasi, lalu pesanan bertambah", () => {
  let s = tandaiSudahGanti(contohPrd(), budi);
  expect(orang(s, budi).status).toBe("menunggu-konfirmasi");
  expect(orang(batalkanTanda(s, budi), budi).status).toBe("belum-bayar");

  s = konfirmasiBayar(s, budi);
  expect(orang(s, budi).status).toBe("lunas");

  s = ubahJumlah(s, budi, idMenu("Kopi hitam"), 1);
  expect(orang(s, budi)).toMatchObject({
    status: "kurang-bayar",
    kekurangan: 5_000,
  });
  s = konfirmasiBayar(tandaiSudahGanti(s, budi), budi);
  expect(orang(s, budi).status).toBe("lunas");
});

test("semua lunas hanya kalau selisih beres dan tiap teman lunas", () => {
  let s = contohPrd();
  for (const id of [budi, citra, dimas]) {
    s = konfirmasiBayar(tandaiSudahGanti(s, id), id);
  }
  expect(lihat(s).semuaLunas).toBe(false);

  s = pilihCara(s, { cara: "ditanggung-pembayar" });
  expect(lihat(s).semuaLunas).toBe(true);
  expect(orang(s, andi).nominal).toBe(27_000);
});

test("pembayar sendirian tidak dianggap semua lunas", () => {
  const s = ubahJumlah(tagihanKosong(5_000), andi, idMenu("Kopi hitam"), 1);
  expect(lihat(s).beres).toBe(true);
  expect(lihat(s).semuaLunas).toBe(false);
});

test("teman hanya menerima urusannya sendiri", () => {
  const penuh = pilihCara(contohPrd(), { cara: "dibebankan", orangId: budi });
  const data = untukTeman(penuh, budi);

  expect(ringkasSaya(data)).toEqual(orang(penuh, budi));
  expect(data.teman.map((t) => t.nama)).toEqual(["Budi", "Citra", "Dimas"]);
  expect(Object.keys(data).sort()).toEqual(
    ["infoBayar", "kenalan", "menu", "pembayar", "saya", "teman"].sort(),
  );
  expect(Object.keys(data.teman[0]).sort()).toEqual(["id", "nama"]);
  expect(JSON.stringify(data)).not.toContain("87000");
});

test("pembayar dan nama yang tidak dikenal tidak bisa dipakai teman", () => {
  expect(untukTeman(contohPrd(), andi).saya).toBeNull();
  expect(untukTeman(contohPrd(), "entah").saya).toBeNull();
  expect(untukTeman(contohPrd(), undefined).saya).toBeNull();
});

test("tap teman langsung terlihat sebelum server menjawab", () => {
  let data = untukTeman(tagihanKosong(87_000), undefined);
  data = terapkanTeman(data, { jenis: "tambah-orang", id: budi, nama: "Budi" });
  data = terapkanTeman(data, {
    jenis: "ubah-jumlah",
    orangId: budi,
    menuId: idMenu("Mie Aceh"),
    beda: 2,
  });
  expect(ringkasSaya(data)).toMatchObject({
    nama: "Budi",
    nominal: 36_000,
    status: "belum-bayar",
  });
  data = terapkanTeman(data, { jenis: "pilih-nama", orangId: null });
  expect(ringkasSaya(data)).toBeNull();
  expect(data.teman).toEqual([{ id: budi, nama: "Budi" }]);
});
