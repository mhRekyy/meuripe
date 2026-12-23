// Data sementara satu tagihan dan perubahannya. Semua rumus ada di hitungan.ts.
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
};

export type TagihanSementara = {
  totalDibayar: number;
  infoBayar: string;
  pembayarId: string;
  orang: OrangTagihan[];
  /** Orang yang pesanannya sedang diisi. */
  orangAktifId: string;
  /** Nama yang dipilih di layar teman. */
  temanAktifId?: string;
  cara: CaraPenyelesaian | null;
};

export type Simpanan = { menu: ItemMenu[]; tagihan: TagihanSementara | null };

const JUMLAH_MAKSIMAL = 99;

export const simpananAwal: Simpanan = {
  menu: [
    { id: "menu-1", nama: "Kopi hitam", harga: 5_000 },
    { id: "menu-2", nama: "Kopi sanger", harga: 12_000 },
    { id: "menu-3", nama: "Teh tarik", harga: 10_000 },
    { id: "menu-4", nama: "Mie Aceh", harga: 18_000 },
    { id: "menu-5", nama: "Roti bakar", harga: 9_000 },
  ],
  tagihan: null,
};

function orangBaru(id: string, nama: string): OrangTagihan {
  return { id, nama: nama.trim(), isi: {}, ditandai: 0, dikonfirmasi: 0 };
}

export function buatTagihan(
  simpanan: Simpanan,
  {
    nama,
    total,
    infoBayar,
  }: { nama: string; total: number; infoBayar: string },
): Simpanan {
  const pembayar = orangBaru("orang-1", nama);
  return {
    ...simpanan,
    tagihan: {
      totalDibayar: total,
      infoBayar: infoBayar.trim(),
      pembayarId: pembayar.id,
      orang: [pembayar],
      orangAktifId: pembayar.id,
      cara: null,
    },
  };
}

function ubahTagihan(
  simpanan: Simpanan,
  ubah: (tagihan: TagihanSementara) => Partial<TagihanSementara>,
): Simpanan {
  const { tagihan } = simpanan;
  if (!tagihan) return simpanan;
  return { ...simpanan, tagihan: { ...tagihan, ...ubah(tagihan) } };
}

function ubahOrang(
  simpanan: Simpanan,
  orangId: string,
  ubah: (orang: OrangTagihan) => Partial<OrangTagihan>,
): Simpanan {
  return ubahTagihan(simpanan, ({ orang }) => ({
    orang: orang.map((o) => (o.id === orangId ? { ...o, ...ubah(o) } : o)),
  }));
}

export function namaSudahAda(tagihan: TagihanSementara, nama: string): boolean {
  const samakan = (teks: string) => teks.trim().toLocaleLowerCase("id");
  return tagihan.orang.some((o) => samakan(o.nama) === samakan(nama));
}

export function tambahOrang(simpanan: Simpanan, nama: string): Simpanan {
  return ubahTagihan(simpanan, ({ orang }) => {
    const baru = orangBaru(`orang-${orang.length + 1}`, nama);
    return { orang: [...orang, baru], orangAktifId: baru.id };
  });
}

/** Teman menambah namanya sendiri, tanpa mengubah layar pembayar. */
export function gabungSebagaiTeman(simpanan: Simpanan, nama: string): Simpanan {
  const orangAktifId = simpanan.tagihan?.orangAktifId;
  if (!orangAktifId) return simpanan;
  return ubahTagihan(tambahOrang(simpanan, nama), (baru) => ({
    orangAktifId,
    temanAktifId: baru.orangAktifId,
  }));
}

/** `undefined` berarti belum memilih nama. */
export function pilihTeman(
  simpanan: Simpanan,
  temanAktifId: string | undefined,
): Simpanan {
  return ubahTagihan(simpanan, () => ({ temanAktifId }));
}

export function pilihOrang(simpanan: Simpanan, orangId: string): Simpanan {
  return ubahTagihan(simpanan, () => ({ orangAktifId: orangId }));
}

export function ubahJumlah(
  simpanan: Simpanan,
  orangId: string,
  menuId: string,
  beda: number,
): Simpanan {
  return ubahOrang(simpanan, orangId, ({ isi }) => {
    const jumlah = (isi[menuId] ?? 0) + beda;
    return {
      isi: {
        ...isi,
        [menuId]: Math.min(JUMLAH_MAKSIMAL, Math.max(0, jumlah)),
      },
    };
  });
}

/** Item baru masuk ke menu langganan dan langsung dipesan satu. */
export function tambahMenu(
  simpanan: Simpanan,
  orangId: string,
  { nama, harga }: { nama: string; harga: number },
): Simpanan {
  const id = `menu-${simpanan.menu.length + 1}`;
  const menu = [...simpanan.menu, { id, nama: nama.trim(), harga }];
  return ubahJumlah({ ...simpanan, menu }, orangId, id, 1);
}

export function pilihCara(
  simpanan: Simpanan,
  cara: CaraPenyelesaian,
): Simpanan {
  return ubahTagihan(simpanan, () => ({ cara }));
}

export function tandaiSudahGanti(
  simpanan: Simpanan,
  orangId: string,
): Simpanan {
  const orang = ringkas(simpanan)?.orang.find(({ id }) => id === orangId);
  if (!orang) return simpanan;
  return ubahOrang(simpanan, orangId, () => ({ ditandai: orang.kekurangan }));
}

export function batalkanTanda(simpanan: Simpanan, orangId: string): Simpanan {
  return ubahOrang(simpanan, orangId, () => ({ ditandai: 0 }));
}

export function konfirmasiBayar(simpanan: Simpanan, orangId: string): Simpanan {
  return ubahOrang(simpanan, orangId, ({ ditandai, dikonfirmasi }) => ({
    ditandai: 0,
    dikonfirmasi: dikonfirmasi + ditandai,
  }));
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

function keHitungan(menu: ItemMenu[], tagihan: TagihanSementara): Tagihan {
  return {
    totalDibayar: tagihan.totalDibayar,
    pembayarId: tagihan.pembayarId,
    orang: tagihan.orang.map((o) => ({
      id: o.id,
      pesanan: pesananOrang(menu, o),
    })),
  };
}

/** Nominal tiap orang kalau selisih diselesaikan dengan cara ini. */
export function pratinjauCara(
  { menu, tagihan }: Simpanan,
  cara: CaraPenyelesaian,
): Map<string, number> {
  if (!tagihan) return new Map();
  const data = keHitungan(menu, tagihan);
  const hasil = selesaikanSelisih(data, cara);
  const bagian =
    hasil.status === "selesai" ? hasil.bagian : hitungBagianPesanan(data);
  return new Map(bagian.map((b) => [b.orangId, b.nominal]));
}

export function ringkas(simpanan: Simpanan): Ringkasan | null {
  const { menu, tagihan } = simpanan;
  if (!tagihan) return null;

  const data = keHitungan(menu, tagihan);
  const selisih = hitungSelisih(data);
  const cara = selisih.tanda === "belum-diakui" ? tagihan.cara : null;
  const bagianPesanan = hitungBagianPesanan(data);
  const nominal = cara
    ? pratinjauCara(simpanan, cara)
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
      pesanan: pesananOrang(menu, o),
      nominal: tanggungan,
      tambahan: tanggungan - bagianPesanan[i].nominal,
      ...hitungStatusBayar({
        utang: utang.get(o.id) ?? 0,
        ditandai: o.ditandai,
        dikonfirmasi: o.dikonfirmasi,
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
