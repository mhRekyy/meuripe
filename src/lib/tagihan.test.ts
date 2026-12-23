import { expect, test } from "vitest";
import {
  batalkanTanda,
  buatTagihan,
  gabungSebagaiTeman,
  konfirmasiBayar,
  namaSudahAda,
  pilihCara,
  pilihTeman,
  ringkas,
  simpananAwal,
  tambahMenu,
  tambahOrang,
  tandaiSudahGanti,
  ubahJumlah,
  type Simpanan,
} from "./tagihan";

const [andi, budi, citra, dimas] = [1, 2, 3, 4].map((n) => `orang-${n}`);

const idMenu = (nama: string) =>
  simpananAwal.menu.find((item) => item.nama === nama)!.id;

/** Contoh PRD: 18.000 + 23.000 + 15.000 + 22.000 dari total 87.000. */
function contohPrd(): Simpanan {
  let s = buatTagihan(simpananAwal, {
    nama: " Andi ",
    total: 87_000,
    infoBayar: "",
  });
  for (const nama of ["Budi", "Citra", "Dimas"]) s = tambahOrang(s, nama);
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

const lihat = (s: Simpanan) => ringkas(s)!;
const orang = (s: Simpanan, id: string) =>
  lihat(s).orang.find((o) => o.id === id)!;

test("belum ada tagihan: tidak ada ringkasan", () => {
  expect(ringkas(simpananAwal)).toBeNull();
});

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

test("item baru langsung dipesan dan tersimpan untuk tagihan berikutnya", () => {
  let s = tambahMenu(contohPrd(), dimas, { nama: "Roti canai", harga: 9_000 });
  expect(orang(s, dimas).nominal).toBe(31_000);
  expect(lihat(s).selisih.tanda).toBe("cocok");
  expect(lihat(s).beres).toBe(true);

  s = buatTagihan(s, { nama: "Budi", total: 50_000, infoBayar: "" });
  expect(s.menu.at(-1)).toMatchObject({ nama: "Roti canai", harga: 9_000 });
  expect(lihat(s).orang.map((o) => o.nama)).toEqual(["Budi"]);
});

test("nama yang sama dikenali walau beda huruf besar dan spasi", () => {
  const { tagihan } = contohPrd();
  expect(namaSudahAda(tagihan!, " budi ")).toBe(true);
  expect(namaSudahAda(tagihan!, "Eko")).toBe(false);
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
  let s = buatTagihan(simpananAwal, { nama: "Andi", total: 5_000, infoBayar: "" });
  s = ubahJumlah(s, andi, idMenu("Kopi hitam"), 1);
  expect(lihat(s).beres).toBe(true);
  expect(lihat(s).semuaLunas).toBe(false);
});

test("teman bergabung sendiri tanpa mengubah layar pembayar", () => {
  const awal = buatTagihan(simpananAwal, {
    nama: "Andi",
    total: 87_000,
    infoBayar: "",
  });
  let s = gabungSebagaiTeman(awal, "Budi");
  expect(s.tagihan).toMatchObject({ orangAktifId: andi, temanAktifId: budi });

  s = ubahJumlah(s, budi, idMenu("Mie Aceh"), 1);
  expect(orang(s, budi).nominal).toBe(18_000);
  expect(orang(s, andi).nominal).toBe(0);

  expect(pilihTeman(s, undefined).tagihan?.temanAktifId).toBeUndefined();
});

test("tagihan baru tidak membawa pilihan nama teman yang lama", () => {
  const lama = gabungSebagaiTeman(contohPrd(), "Eko");
  const baru = buatTagihan(lama, { nama: "Budi", total: 1_000, infoBayar: "" });
  expect(baru.tagihan?.temanAktifId).toBeUndefined();
});
