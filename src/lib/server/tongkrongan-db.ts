import "server-only";
import {
  susunTongkrongan,
  type IsiTongkrongan,
  type PerintahSaldo,
  type PotretTongkrongan,
  type TagihanTongkrongan,
} from "../tongkrongan";
import { GalatTagihan, panggil, type AksesKelola } from "./tagihan-db";
import { buatToken, hashToken, tokenValid } from "./token";

/** Token dari link tongkrongan, dan hash akses kelola yang dibawa browser. */
export type AksesTongkrongan = { token: string; bukti: string[] };

type Mentah = Omit<IsiTongkrongan, "tagihan"> & {
  versi: number;
  kanal: string;
  tagihan: (TagihanTongkrongan & { hashKelola: string })[];
};

/** Hash kelola berhenti di sini, yang keluar hanya id orang yang terbukti. */
function saring(
  { versi, kanal, ...isi }: Mentah,
  bukti: string[],
): PotretTongkrongan {
  const saya = isi.tagihan
    .filter((t) => bukti.includes(t.hashKelola))
    .map((t) => t.pembayarId);
  return { versi, kanal, data: susunTongkrongan(isi, [...new Set(saya)]) };
}

export async function bacaTongkrongan({
  token,
  bukti,
}: AksesTongkrongan): Promise<PotretTongkrongan> {
  const mentah = tokenValid(token)
    ? await panggil<Mentah | null>("baca_tongkrongan", { p_token: token })
    : null;
  if (!mentah) throw new GalatTagihan("tidak-ada");
  return saring(mentah, bukti);
}

export async function tambahTagihan(
  { token: tongkrongan, bukti }: AksesTongkrongan,
  baru: { nama: string; total: number; infoBayar: string },
): Promise<{ kelola: string; akses: AksesKelola }> {
  if (!tokenValid(tongkrongan)) throw new GalatTagihan("tidak-ada");
  const token = buatToken();
  const kelola = buatToken();
  const pembayarId = await panggil<string>("tambah_tagihan", {
    p_token: tongkrongan,
    p_nama: baru.nama,
    p_total: baru.total,
    p_info: baru.infoBayar,
    p_token_teman: token,
    p_hash_kelola: hashToken(kelola),
    p_bukti: bukti,
  });
  return { kelola, akses: { token, tongkrongan, pembayarId } };
}

const PERCOBAAN = 5;

/** Saldo selalu dihitung ulang di sini. Angka dari browser hanya dicocokkan. */
async function cobaJalankan(
  { token, bukti }: AksesTongkrongan,
  p: Exclude<PerintahSaldo, { jenis: "batalkan" }>,
): Promise<Mentah> {
  const { versi, data } = await bacaTongkrongan({ token, bukti });
  const saldo = data.saldo.find((s) =>
    p.jenis === "tandai"
      ? s.dari === p.dari && s.ke === p.ke
      : s.menungguId === p.id,
  );
  if (!saldo || saldo.nominal !== p.nominal) throw new GalatTagihan("berubah");
  if (saldo.terhalang) throw new GalatTagihan("terhalang");
  if (p.jenis === "tandai") {
    return panggil<Mentah>("tandai_saldo", {
      p_token: token,
      p_dari: saldo.dari,
      p_ke: saldo.ke,
      p_nominal: saldo.nominal,
      p_rincian: saldo.rincian,
      p_versi: versi,
    });
  }
  return panggil<Mentah>("konfirmasi_saldo", {
    p_token: token,
    p_id: p.id,
    p_bukti: bukti,
    p_versi: versi,
  });
}

export async function jalankanSaldo(
  akses: AksesTongkrongan,
  p: PerintahSaldo,
): Promise<PotretTongkrongan> {
  if (!tokenValid(akses.token)) throw new GalatTagihan("tidak-ada");
  if (p.jenis === "batalkan") {
    const mentah = await panggil<Mentah>("batalkan_saldo", {
      p_token: akses.token,
      p_id: p.id,
    });
    return saring(mentah, akses.bukti);
  }
  for (let i = 1; ; i++) {
    try {
      return saring(await cobaJalankan(akses, p), akses.bukti);
    } catch (e) {
      // Bisa saja ada perubahan lain di antara membaca dan menulis: hitung ulang.
      const berubah = e instanceof GalatTagihan && e.kode === "berubah";
      if (!berubah || i === PERCOBAAN) throw e;
    }
  }
}
