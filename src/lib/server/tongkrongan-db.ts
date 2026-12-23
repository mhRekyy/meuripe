import "server-only";
import {
  susunTongkrongan,
  type IsiTongkrongan,
  type PerintahSaldo,
  type PotretTongkrongan,
} from "../tongkrongan";
import { GalatTagihan, panggil } from "./tagihan-db";
import { buatKelola, buatToken, hashToken, tokenValid } from "./token";

/** Token dari link tongkrongan, dan hash akses kelola yang dibawa browser. */
export type AksesTongkrongan = { token: string; bukti: string[] };

type Mentah = Omit<IsiTongkrongan, "pengelola"> & {
  versi: number;
  kanal: string;
  pengelola: { id: string; hashKelola: string }[];
};

/** Hash kelola berhenti di sini, yang keluar hanya id orang yang terbukti. */
function saring(
  { versi, kanal, pengelola, ...isi }: Mentah,
  bukti: string[],
): PotretTongkrongan {
  const saya = pengelola
    .filter((o) => bukti.includes(o.hashKelola))
    .map((o) => o.id);
  const data = susunTongkrongan(
    { ...isi, pengelola: pengelola.map((o) => o.id) },
    saya,
  );
  return { versi, kanal, data };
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

/** `kelola` hanya terisi untuk yang baru pertama kali bayarin. */
export async function tambahTagihan(
  { token: tongkrongan, bukti }: AksesTongkrongan,
  baru: { nama: string; total: number; infoBayar: string },
): Promise<{ token: string; pembayarId: string; kelola: string | null }> {
  if (!tokenValid(tongkrongan)) throw new GalatTagihan("tidak-ada");
  const token = buatToken();
  const kelola = buatKelola();
  const { pembayarId, kelolaBaru } = await panggil<{
    pembayarId: string;
    kelolaBaru: boolean;
  }>("tambah_tagihan", {
    p_token: tongkrongan,
    p_nama: baru.nama,
    p_total: baru.total,
    p_info: baru.infoBayar,
    p_token_teman: token,
    p_hash_kelola: hashToken(kelola),
    p_bukti: bukti,
  });
  return { token, pembayarId, kelola: kelolaBaru ? kelola : null };
}

/** Semua link kelola lama orang ini langsung mati. */
export async function gantiKelola(
  { token, bukti }: AksesTongkrongan,
  orang: string,
): Promise<string> {
  if (!tokenValid(token)) throw new GalatTagihan("tidak-ada");
  const kelola = buatKelola();
  await panggil("ganti_kelola", {
    p_token: token,
    p_orang: orang,
    p_bukti: bukti,
    p_hash_baru: hashToken(kelola),
  });
  return kelola;
}

/** Link tongkrongan dan semua link temannya langsung mati. */
export async function gantiLinkTongkrongan({
  token,
  bukti,
}: AksesTongkrongan): Promise<string> {
  if (!tokenValid(token)) throw new GalatTagihan("tidak-ada");
  const baru = buatToken();
  await panggil("ganti_link_tongkrongan", {
    p_token: token,
    p_bukti: bukti,
    p_token_baru: baru,
  });
  return baru;
}

const PERCOBAAN = 5;

/** Saldo selalu dihitung ulang di sini. Angka dari browser hanya dicocokkan. */
async function cobaJalankan(
  { token, bukti }: AksesTongkrongan,
  p: Exclude<PerintahSaldo, { jenis: "batalkan" }>,
): Promise<Mentah> {
  const { versi, data } = await bacaTongkrongan({ token, bukti });
  if (p.jenis === "setujui-impas") {
    const impas = data.saldo.find(
      (s) =>
        s.nominal === 0 &&
        [s.dari, s.ke].includes(p.orang) &&
        [s.dari, s.ke].includes(p.lawan),
    );
    if (!impas || p.orang === p.lawan) throw new GalatTagihan("berubah");
    if (impas.terhalang) throw new GalatTagihan("terhalang");
    return panggil<Mentah>("setujui_impas", {
      p_token: token,
      p_orang: p.orang,
      p_lawan: p.lawan,
      p_bukti: bukti,
      p_rincian: impas.rincian,
      p_versi: versi,
    });
  }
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
      p_bukti: akses.bukti,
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
