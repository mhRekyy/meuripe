// Semua tagihan satu tongkrongan dan saldo antar orangnya. Rumusnya ada di
// hitungan.ts.
import { hitungSaldo, type Saldo, type UtangTagihan } from "./hitungan";
import { ringkas, type DataTagihan } from "./tagihan";

export type Anggota = { id: string; nama: string };

export type TagihanTongkrongan = DataTagihan & {
  id: string;
  token: string;
  /** Waktu ISO. */
  dibuat: string;
};

export type Pelunasan = Saldo & {
  id: string;
  /** Waktu ISO, atau `null` selama menunggu penerima. */
  dikonfirmasi: string | null;
};

export type IsiTongkrongan = {
  nama: string;
  orang: Anggota[];
  tagihan: TagihanTongkrongan[];
  pelunasan: Pelunasan[];
};

export type SaldoTampil = Saldo & {
  /** Id pelunasan yang menunggu dan masih cocok dengan saldo sekarang. */
  menungguId: string | null;
  /** Pernah ditandai, tetapi saldonya berubah sebelum dikonfirmasi. */
  tandaBasi: boolean;
  /** Ada pembayaran tagihan asalnya yang masih menunggu konfirmasi. */
  terhalang: boolean;
  /** Browser ini membawa akses kelola penerima uang. */
  sayaPenerima: boolean;
};

export type DataTongkrongan = {
  nama: string;
  orang: Anggota[];
  saldo: SaldoTampil[];
  lunas: Pelunasan[];
  tagihan: {
    id: string;
    token: string;
    dibuat: string;
    pembayarId: string;
    totalDibayar: number;
    status: "selisih" | "belum-lunas" | "lunas";
  }[];
  /** Orang yang akses kelolanya ada di browser ini. */
  saya: string[];
  /** Orang yang pernah jadi pembayar. Namanya perlu bukti untuk dipakai lagi. */
  pernahBayar: string[];
};

export type PotretTongkrongan = {
  versi: number;
  kanal: string;
  data: DataTongkrongan;
};

/** Perubahan yang dikirim browser dari halaman tongkrongan. */
export type PerintahSaldo =
  | { jenis: "tandai"; dari: string; ke: string; nominal: number }
  | { jenis: "batalkan"; id: string }
  | { jenis: "konfirmasi"; id: string; nominal: number };

function tulisRincian(rincian: UtangTagihan[]): string {
  return JSON.stringify(
    rincian.map((u) => [u.tagihanId, u.dari, u.ke, u.nominal]).sort(),
  );
}

function samaPersis(a: Saldo, b: Saldo): boolean {
  return (
    a.dari === b.dari &&
    a.ke === b.ke &&
    a.nominal === b.nominal &&
    tulisRincian(a.rincian) === tulisRincian(b.rincian)
  );
}

const sepasang = (a: Saldo, b: Saldo) =>
  (a.dari === b.dari && a.ke === b.ke) || (a.dari === b.ke && a.ke === b.dari);

/** Data untuk layar. `saya` adalah orang yang terbukti lewat akses kelola. */
export function susunTongkrongan(
  isi: IsiTongkrongan,
  saya: string[],
): DataTongkrongan {
  const ringkasan = isi.tagihan.map((t) => ({ t, r: ringkas(t) }));
  const utang = ringkasan.flatMap(({ t, r }) =>
    r.orang
      .filter((o) => !o.pembayar)
      .map((o): UtangTagihan => ({
        tagihanId: t.id,
        dari: o.id,
        ke: t.pembayarId,
        nominal: o.kekurangan,
      })),
  );
  const ditandai = new Set(
    isi.tagihan.flatMap((t) =>
      t.orang.filter((o) => o.ditandai > 0).map((o) => `${t.id} ${o.id}`),
    ),
  );
  const menunggu = isi.pelunasan.filter((p) => p.dikonfirmasi === null);

  return {
    nama: isi.nama,
    orang: isi.orang,
    saldo: hitungSaldo(utang).map((s) => {
      const tanda = menunggu.find((p) => sepasang(p, s));
      const cocok = tanda !== undefined && samaPersis(tanda, s);
      return {
        ...s,
        menungguId: cocok ? tanda.id : null,
        tandaBasi: tanda !== undefined && !cocok,
        terhalang: s.rincian.some((u) => ditandai.has(`${u.tagihanId} ${u.dari}`)),
        sayaPenerima: saya.includes(s.ke),
      };
    }),
    lunas: isi.pelunasan.filter((p) => p.dikonfirmasi !== null),
    tagihan: ringkasan
      .map(({ t, r }) => ({
        id: t.id,
        token: t.token,
        dibuat: t.dibuat,
        pembayarId: t.pembayarId,
        totalDibayar: t.totalDibayar,
        status: !r.beres
          ? ("selisih" as const)
          : r.orang.some((o) => o.kekurangan > 0)
            ? ("belum-lunas" as const)
            : ("lunas" as const),
      }))
      .reverse(),
    saya,
    pernahBayar: [...new Set(isi.tagihan.map((t) => t.pembayarId))],
  };
}
