// Logika hitungan tagihan. Semua uang adalah integer rupiah.
// Aturan produk: docs/PRD.md, bagian "Aturan hitungan dan kasus khusus".

export type ItemPesanan = { harga: number; jumlah: number };

export type Orang = { id: string; pesanan: ItemPesanan[] };

export type Tagihan = {
  totalDibayar: number;
  pembayarId: string;
  /** Semua orang di tagihan, termasuk pembayar. */
  orang: Orang[];
};

/** Nominal yang menjadi tanggungan satu orang. */
export type Bagian = { orangId: string; nominal: number };

export type Selisih = {
  /** Total dibayar - jumlah semua pesanan. Negatif kalau kelebihan isi. */
  nominal: number;
  tanda: "cocok" | "belum-diakui" | "perlu-dicek";
};

export type CaraPenyelesaian =
  | { cara: "ditanggung-pembayar" }
  | { cara: "dibagi-rata" }
  | { cara: "dibebankan"; orangId: string };

export type HasilPenyelesaian =
  | { status: "selesai"; bagian: Bagian[] }
  | { status: "perlu-dicek"; selisih: number };

export type StatusBayar =
  | "belum-bayar"
  | "menunggu-konfirmasi"
  | "lunas"
  | "kurang-bayar";

export type RincianStatusBayar = {
  /** `null` kalau tidak ada yang perlu diganti. */
  status: StatusBayar | null;
  /** Utang yang belum dikonfirmasi pembayar. */
  kekurangan: number;
  /** Uang terkonfirmasi yang melebihi utang. */
  kelebihan: number;
};

export function hitungTotalPesanan(pesanan: ItemPesanan[]): number {
  return jumlahkan(
    pesanan.map(({ harga, jumlah }) => {
      pastikanRupiah(harga, "Harga");
      if (!Number.isSafeInteger(jumlah) || jumlah < 1) {
        throw new RangeError(
          `Jumlah item harus bilangan bulat minimal 1, bukan ${jumlah}`,
        );
      }
      return harga * jumlah;
    }),
  );
}

/** Bagian tiap orang menurut pesanannya sendiri, sebelum selisih dibagi. */
export function hitungBagianPesanan(tagihan: Tagihan): Bagian[] {
  pastikanTagihan(tagihan);
  return tagihan.orang.map(({ id, pesanan }) => ({
    orangId: id,
    nominal: hitungTotalPesanan(pesanan),
  }));
}

export function hitungSelisih(tagihan: Tagihan): Selisih {
  const totalPesanan = jumlahkan(
    hitungBagianPesanan(tagihan).map(({ nominal }) => nominal),
  );
  const nominal = tagihan.totalDibayar - totalPesanan;

  if (nominal === 0) return { nominal, tanda: "cocok" };
  return { nominal, tanda: nominal > 0 ? "belum-diakui" : "perlu-dicek" };
}

/**
 * Membagi selisih sehingga jumlah semua bagian sama persis dengan total yang
 * dibayar. Kelebihan isi tidak dibagi, hanya ditandai perlu dicek.
 */
export function selesaikanSelisih(
  tagihan: Tagihan,
  cara: CaraPenyelesaian,
): HasilPenyelesaian {
  const { nominal: selisih, tanda } = hitungSelisih(tagihan);
  if (tanda === "perlu-dicek") return { status: "perlu-dicek", selisih };

  // Sisa pembulatan bagi rata ditanggung pembayar, jadi tambahan tiap teman sama.
  const jumlahOrang = tagihan.orang.length;
  const tambahanSemua =
    cara.cara === "dibagi-rata" ? Math.floor(selisih / jumlahOrang) : 0;
  const sisa = selisih - tambahanSemua * jumlahOrang;
  const penanggungSisa =
    cara.cara === "dibebankan" ? cara.orangId : tagihan.pembayarId;
  if (!tagihan.orang.some(({ id }) => id === penanggungSisa)) {
    throw new RangeError(`Orang "${penanggungSisa}" tidak ada di tagihan`);
  }

  return {
    status: "selesai",
    bagian: hitungBagianPesanan(tagihan).map(({ orangId, nominal }) => ({
      orangId,
      nominal:
        nominal + tambahanSemua + (orangId === penanggungSisa ? sisa : 0),
    })),
  };
}

/** Utang tiap teman ke pembayar. Pembayar sendiri tidak ikut. */
export function hitungUtang(bagian: Bagian[], pembayarId: string): Bagian[] {
  for (const { nominal } of bagian) pastikanRupiah(nominal, "Bagian");
  if (!bagian.some(({ orangId }) => orangId === pembayarId)) {
    throw new RangeError(`Pembayar "${pembayarId}" tidak ada di daftar bagian`);
  }
  return bagian.filter(({ orangId }) => orangId !== pembayarId);
}

export function hitungStatusBayar({
  utang,
  ditandai,
  dikonfirmasi,
}: {
  utang: number;
  /** Ditandai "sudah ganti" oleh teman, tetapi belum dikonfirmasi pembayar. */
  ditandai: number;
  /** Sudah dikonfirmasi pembayar. */
  dikonfirmasi: number;
}): RincianStatusBayar {
  pastikanRupiah(utang, "Utang");
  pastikanRupiah(ditandai, "Nominal yang ditandai");
  pastikanRupiah(dikonfirmasi, "Nominal yang dikonfirmasi");

  return {
    status: tentukanStatus(utang, ditandai, dikonfirmasi),
    kekurangan: Math.max(0, utang - dikonfirmasi),
    kelebihan: Math.max(0, dikonfirmasi - utang),
  };
}

function tentukanStatus(
  utang: number,
  ditandai: number,
  dikonfirmasi: number,
): StatusBayar | null {
  if (dikonfirmasi > 0 && dikonfirmasi >= utang) return "lunas";
  if (ditandai > 0) return "menunggu-konfirmasi";
  if (utang === 0) return null;
  return dikonfirmasi > 0 ? "kurang-bayar" : "belum-bayar";
}

function pastikanTagihan({ totalDibayar, pembayarId, orang }: Tagihan): void {
  pastikanRupiah(totalDibayar, "Total dibayar");
  const id = new Set(orang.map((o) => o.id));
  if (id.size !== orang.length) {
    throw new RangeError("Ada orang yang tercatat dua kali di tagihan");
  }
  if (!id.has(pembayarId)) {
    throw new RangeError(`Pembayar "${pembayarId}" tidak ada di tagihan`);
  }
}

function pastikanRupiah(nilai: number, nama: string): void {
  if (!Number.isSafeInteger(nilai) || nilai < 0) {
    throw new RangeError(
      `${nama} harus rupiah bulat dan tidak negatif, bukan ${nilai}`,
    );
  }
}

function jumlahkan(nominal: number[]): number {
  return nominal.reduce((total, n) => {
    pastikanRupiah(total + n, "Jumlah");
    return total + n;
  }, 0);
}
