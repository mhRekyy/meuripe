// Bentuk data satu tagihan, perubahannya, dan ringkasannya. Dipakai server dan
// browser. Semua rumus ada di hitungan.ts.
import {
  hitungBagianPesanan,
  hitungSelisih,
  hitungStatusBayar,
  hitungTotalPesanan,
  hitungUtang,
  selesaikanSelisih,
  type CaraPenyelesaian,
  type RincianStatusBayar,
  type Selisih,
  type Tagihan,
} from "./hitungan";

export type ItemMenu = { id: string; nama: string; harga: number };

export type OrangTagihan = {
  id: string;
  nama: string;
  /** Jumlah per id menu. */
  isi: Record<string, number>;
  ditandai: number;
  dikonfirmasi: number;
  /** Sudah lunas lewat saldo tongkrongan, terpisah dari tagihan ini. */
  lewatSaldo: number;
};

/** Seluruh isi tagihan. Hanya dikirim ke browser yang membawa akses kelola. */
export type DataTagihan = {
  totalDibayar: number;
  infoBayar: string;
  pembayarId: string;
  orang: OrangTagihan[];
  menu: ItemMenu[];
  cara: CaraPenyelesaian | null;
  /** Anggota tongkrongan yang belum ada di tagihan ini. */
  kenalan: { id: string; nama: string }[];
};

/** Yang boleh dilihat teman: urusannya sendiri dan daftar nama untuk dipilih. */
export type DataTeman = {
  pembayar: string;
  infoBayar: string;
  teman: { id: string; nama: string }[];
  kenalan: { id: string; nama: string }[];
  menu: ItemMenu[];
  saya: (OrangTagihan & { tambahan: number }) | null;
};

/** Isi tagihan pada satu versi, sesuai hak pembacanya. */
export type Potret = { versi: number; kanal: string } & (
  | { peran: "pembayar"; data: DataTagihan }
  | { peran: "teman"; data: DataTeman }
);

/** Perubahan yang dikirim browser ke server. */
export type Perintah =
  | { jenis: "ubah-jumlah"; orangId: string; menuId: string; beda: number }
  | { jenis: "tambah-orang"; id: string; nama: string }
  | {
      jenis: "tambah-menu";
      id: string;
      orangId: string;
      nama: string;
      harga: number;
    }
  | { jenis: "tandai"; orangId: string; nominal: number }
  | { jenis: "batalkan"; orangId: string }
  | { jenis: "konfirmasi"; orangId: string; nominal: number }
  | { jenis: "pilih-cara"; cara: CaraPenyelesaian }
  | { jenis: "pilih-nama"; orangId: string | null }
  | { jenis: "hapus" };

export const JUMLAH_MAKSIMAL = 99;

function orangBaru(id: string, nama: string): OrangTagihan {
  return {
    id,
    nama: nama.trim(),
    isi: {},
    ditandai: 0,
    dikonfirmasi: 0,
    lewatSaldo: 0,
  };
}

const samakan = (teks: string) =>
  teks.trim().replace(/\s+/g, " ").toLocaleLowerCase("id");

export function namaSudahAda(terpakai: string[], nama: string): boolean {
  return terpakai.some((n) => samakan(n) === samakan(nama));
}

/** Nama yang diketik bisa jadi anggota tongkrongan yang sudah punya id. */
export function cariKenalan(kenalan: DataTagihan["kenalan"], nama: string) {
  return kenalan.find((k) => samakan(k.nama) === samakan(nama));
}

function ubahIsi(orang: OrangTagihan, menuId: string, beda: number) {
  const jumlah = (orang.isi[menuId] ?? 0) + beda;
  return {
    ...orang.isi,
    [menuId]: Math.min(JUMLAH_MAKSIMAL, Math.max(0, jumlah)),
  };
}

function terapkanKeOrang<T extends OrangTagihan>(orang: T, p: Perintah): T {
  if (!("orangId" in p) || p.orangId !== orang.id) return orang;
  switch (p.jenis) {
    case "ubah-jumlah":
      return { ...orang, isi: ubahIsi(orang, p.menuId, p.beda) };
    case "tambah-menu":
      return { ...orang, isi: ubahIsi(orang, p.id, 1) };
    case "tandai":
      return { ...orang, ditandai: p.nominal };
    case "batalkan":
      return { ...orang, ditandai: 0 };
    case "konfirmasi":
      return {
        ...orang,
        ditandai: 0,
        dikonfirmasi: orang.dikonfirmasi + p.nominal,
      };
    default:
      return orang;
  }
}

function terapkanKeMenu(menu: ItemMenu[], p: Perintah): ItemMenu[] {
  if (p.jenis !== "tambah-menu") return menu;
  return [...menu, { id: p.id, nama: p.nama.trim(), harga: p.harga }];
}

/** Hasil sementara di layar sebelum server menjawab. */
export function terapkan(data: DataTagihan, p: Perintah): DataTagihan {
  const orang = data.orang.map((o) => terapkanKeOrang(o, p));
  if (p.jenis === "tambah-orang") orang.push(orangBaru(p.id, p.nama));
  return {
    ...data,
    orang,
    kenalan: data.kenalan.filter(({ id }) => !orang.some((o) => o.id === id)),
    menu: terapkanKeMenu(data.menu, p),
    cara: p.jenis === "pilih-cara" ? p.cara : data.cara,
  };
}

export function terapkanTeman(data: DataTeman, p: Perintah): DataTeman {
  if (p.jenis === "tambah-orang") {
    const saya = { ...orangBaru(p.id, p.nama), tambahan: 0 };
    return {
      ...data,
      teman: [...data.teman, { id: saya.id, nama: saya.nama }],
      kenalan: data.kenalan.filter(({ id }) => id !== saya.id),
      saya,
    };
  }
  if (p.jenis === "pilih-nama" && p.orangId === null) {
    return { ...data, saya: null };
  }
  return {
    ...data,
    menu: terapkanKeMenu(data.menu, p),
    saya: data.saya && terapkanKeOrang(data.saya, p),
  };
}

export type RingkasanOrang = RincianStatusBayar & {
  id: string;
  nama: string;
  pembayar: boolean;
  pesanan: (ItemMenu & { jumlah: number; subtotal: number })[];
  /** Tanggungan akhir, termasuk bagian selisih. */
  nominal: number;
  /** Bagian selisih yang ikut ditanggung. */
  tambahan: number;
  lewatSaldo: number;
};

export type Ringkasan = {
  selisih: Selisih;
  orang: RingkasanOrang[];
  /** Cara yang sedang berlaku. `null` kalau tidak dipilih atau tidak perlu. */
  cara: CaraPenyelesaian | null;
  /** Selisih Rp0 atau sudah diselesaikan. */
  beres: boolean;
  semuaLunas: boolean;
};

function pesananOrang(menu: ItemMenu[], { isi }: OrangTagihan) {
  return menu.flatMap((item) => {
    const jumlah = isi[item.id] ?? 0;
    if (jumlah === 0) return [];
    const subtotal = hitungTotalPesanan([{ harga: item.harga, jumlah }]);
    return [{ ...item, jumlah, subtotal }];
  });
}

function keHitungan(tagihan: DataTagihan): Tagihan {
  return {
    totalDibayar: tagihan.totalDibayar,
    pembayarId: tagihan.pembayarId,
    orang: tagihan.orang.map((o) => ({
      id: o.id,
      pesanan: pesananOrang(tagihan.menu, o),
    })),
  };
}

/** Nominal tiap orang kalau selisih diselesaikan dengan cara ini. */
export function pratinjauCara(
  tagihan: DataTagihan,
  cara: CaraPenyelesaian,
): Map<string, number> {
  const data = keHitungan(tagihan);
  const hasil = selesaikanSelisih(data, cara);
  const bagian =
    hasil.status === "selesai" ? hasil.bagian : hitungBagianPesanan(data);
  return new Map(bagian.map((b) => [b.orangId, b.nominal]));
}

export function ringkas(tagihan: DataTagihan): Ringkasan {
  const data = keHitungan(tagihan);
  const selisih = hitungSelisih(data);
  const cara = selisih.tanda === "belum-diakui" ? tagihan.cara : null;
  const bagianPesanan = hitungBagianPesanan(data);
  const nominal = cara
    ? pratinjauCara(tagihan, cara)
    : new Map(bagianPesanan.map((b) => [b.orangId, b.nominal]));
  const utang = new Map(
    hitungUtang(
      [...nominal].map(([orangId, n]) => ({ orangId, nominal: n })),
      tagihan.pembayarId,
    ).map((b) => [b.orangId, b.nominal]),
  );

  const orang = tagihan.orang.map((o, i): RingkasanOrang => {
    const tanggungan = nominal.get(o.id) ?? 0;
    return {
      id: o.id,
      nama: o.nama,
      pembayar: o.id === tagihan.pembayarId,
      pesanan: pesananOrang(tagihan.menu, o),
      nominal: tanggungan,
      tambahan: tanggungan - bagianPesanan[i].nominal,
      lewatSaldo: o.lewatSaldo,
      ...hitungStatusBayar({
        utang: utang.get(o.id) ?? 0,
        ditandai: o.ditandai,
        dikonfirmasi: o.dikonfirmasi,
        lewatSaldo: o.lewatSaldo,
      }),
    };
  });

  const beres = selisih.tanda === "cocok" || cara !== null;
  const berstatus = orang.filter(({ status }) => status !== null);
  return {
    selisih,
    orang,
    cara,
    beres,
    semuaLunas:
      beres &&
      berstatus.length > 0 &&
      berstatus.every(({ status }) => status === "lunas"),
  };
}

/** Menyaring tagihan untuk link teman. Data orang lain tidak ikut terkirim. */
export function untukTeman(
  tagihan: DataTagihan,
  sayaId: string | undefined,
): DataTeman {
  const { orang } = ringkas(tagihan);
  const teman = orang.filter((o) => !o.pembayar);
  const saya = teman.find(({ id }) => id === sayaId);
  const isi = tagihan.orang.find(({ id }) => id === saya?.id);
  return {
    pembayar: orang.find((o) => o.pembayar)!.nama,
    infoBayar: tagihan.infoBayar,
    teman: teman.map(({ id, nama }) => ({ id, nama })),
    kenalan: tagihan.kenalan,
    menu: tagihan.menu,
    saya: saya && isi ? { ...isi, tambahan: saya.tambahan } : null,
  };
}

/** Ringkasan untuk teman itu sendiri, dari data yang boleh dilihatnya. */
export function ringkasSaya({ menu, saya }: DataTeman): RingkasanOrang | null {
  if (!saya) return null;
  const pesanan = pesananOrang(menu, saya);
  const nominal = hitungTotalPesanan(pesanan) + saya.tambahan;
  return {
    id: saya.id,
    nama: saya.nama,
    pembayar: false,
    pesanan,
    nominal,
    tambahan: saya.tambahan,
    lewatSaldo: saya.lewatSaldo,
    ...hitungStatusBayar({
      utang: nominal,
      ditandai: saya.ditandai,
      dikonfirmasi: saya.dikonfirmasi,
      lewatSaldo: saya.lewatSaldo,
    }),
  };
}
