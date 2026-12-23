import "server-only";
import {
  namaSudahAda,
  ringkas,
  untukTeman,
  type DataTagihan,
  type Perintah,
  type Potret,
} from "../tagihan";
import { database } from "./supabase";
import {
  buatKelola,
  buatToken,
  hashToken,
  kelolaValid,
  tokenValid,
} from "./token";

/** Token dari link, dan hash link kelola serta nama dari cookie pengirim. */
export type Akses = { token: string; bukti?: string[]; sayaId?: string };

export type KodeGalat =
  | "tidak-ada"
  | "tidak-boleh"
  | "nama-ada"
  | "berubah"
  | "terlalu-banyak"
  | "sudah-dilunasi"
  | "terhalang";

export class GalatTagihan extends Error {
  constructor(readonly kode: KodeGalat) {
    super(kode);
  }
}

const kodeDatabase: Record<string, KodeGalat> = {
  MR403: "tidak-boleh",
  MR404: "tidak-ada",
  MR409: "nama-ada",
  MR412: "berubah",
  MR422: "terlalu-banyak",
  MR423: "sudah-dilunasi",
};

type Mentah = DataTagihan & {
  versi: number;
  kanal: string;
  /** Milik pembayar. `null` kalau link kelolanya sudah dimatikan. */
  hashKelola: string | null;
};

function membawaKelola(bukti: string[] = [], hash: string | null): boolean {
  return hash !== null && bukti.includes(hash);
}

export async function panggil<T>(fungsi: string, isi: object): Promise<T> {
  const { data, error } = await database().rpc(fungsi, isi);
  if (!error) return data as T;
  const kode = kodeDatabase[error.code];
  if (kode) throw new GalatTagihan(kode);
  throw new Error(`Database gagal di ${fungsi}: ${error.code} ${error.message}`);
}

async function baca(token: string): Promise<Mentah> {
  const mentah = tokenValid(token)
    ? await panggil<Mentah | null>("baca_tagihan", { p_token: token })
    : null;
  if (!mentah) throw new GalatTagihan("tidak-ada");
  return mentah;
}

/** Hash kelola tidak pernah ikut keluar, dan teman hanya mendapat datanya sendiri. */
function saring(
  { versi, kanal, hashKelola, ...data }: Mentah,
  { bukti, sayaId }: Akses,
): Potret {
  return membawaKelola(bukti, hashKelola)
    ? { versi, kanal, peran: "pembayar", data }
    : { versi, kanal, peran: "teman", data: untukTeman(data, sayaId) };
}

export async function bacaTagihan(akses: Akses): Promise<Potret> {
  return saring(await baca(akses.token), akses);
}

export async function buatTagihan(baru: {
  nama: string;
  total: number;
  infoBayar: string;
}): Promise<{ token: string; kelola: string }> {
  const token = buatToken();
  const kelola = buatKelola();
  await panggil("buat_tagihan", {
    p_nama: baru.nama,
    p_total: baru.total,
    p_info: baru.infoBayar,
    p_token_tongkrongan: buatToken(),
    p_token_teman: token,
    p_hash_kelola: hashToken(kelola),
  });
  return { token, kelola };
}

export type AksesKelola = {
  orangId: string;
  pembayar: string;
  /** Token link tongkrongan. */
  tongkrongan: string;
  namaTongkrongan: string;
};

/** Hanya membaca, tidak mengaktifkan apa pun. */
export async function aksesDariKelola(
  kelola: string | undefined,
): Promise<AksesKelola | null> {
  if (!kelolaValid(kelola)) return null;
  return panggil<AksesKelola | null>("akses_dari_kelola", {
    p_hash_kelola: hashToken(kelola),
  });
}

const PERCOBAAN = 5;

/** Nominal dihitung di server. Kalau beda dari yang dilihat pengirim, ditolak. */
async function tandai(token: string, orangId: string, nominal: number) {
  for (let i = 0; i < PERCOBAAN; i++) {
    const mentah = await baca(token);
    const orang = ringkas(mentah).orang.find(({ id }) => id === orangId);
    if (!orang || orang.pembayar) throw new GalatTagihan("tidak-ada");
    if (orang.kekurangan !== nominal) break;
    try {
      return await panggil<Mentah>("tandai_ganti", {
        p_token: token,
        p_orang: orangId,
        p_nominal: nominal,
        p_versi: mentah.versi,
      });
    } catch (e) {
      // Ada perubahan lain di antara membaca dan menulis: hitung ulang.
      if (!(e instanceof GalatTagihan && e.kode === "berubah")) throw e;
    }
  }
  throw new GalatTagihan("berubah");
}

/**
 * Menjalankan satu perubahan. Hak pengelola diperiksa lagi di database, jadi
 * token yang salah tetap ditolak walau pemeriksaan di sini terlewat.
 * Hasil `null` berarti tagihannya sudah dihapus.
 */
export async function jalankan(
  akses: Akses,
  p: Perintah,
): Promise<{ potret: Potret; sayaId?: string } | null> {
  const { token } = akses;
  const awal = await baca(token);
  const pengelola = membawaKelola(akses.bukti, awal.hashKelola);
  const p_token = token;
  const p_hash_kelola = pengelola ? awal.hashKelola : "";

  if (!pengelola) {
    const khususPengelola = ["konfirmasi", "pilih-cara", "hapus"];
    const punyaOrangLain =
      p.jenis !== "pilih-nama" && "orangId" in p && p.orangId !== akses.sayaId;
    if (khususPengelola.includes(p.jenis) || punyaOrangLain) {
      throw new GalatTagihan("tidak-boleh");
    }
  }
  // Nama pembayar tidak bisa dipilih lewat link teman.
  if (!pengelola && akses.sayaId === awal.pembayarId) {
    throw new GalatTagihan("tidak-boleh");
  }

  const selesai = (mentah: Mentah, sayaId = akses.sayaId) => ({
    potret: saring(mentah, { ...akses, sayaId }),
    sayaId,
  });

  switch (p.jenis) {
    case "ubah-jumlah":
      return selesai(
        await panggil("ubah_jumlah", {
          p_token,
          p_orang: p.orangId,
          p_menu: p.menuId,
          p_beda: p.beda,
        }),
      );
    case "tambah-orang": {
      const mentah = await panggil<Mentah>("tambah_orang", {
        p_token,
        p_id: p.id,
        p_nama: p.nama,
      });
      // Anggota lama memakai id yang sudah ada, bukan id baru dari browser.
      const id = mentah.orang.find((o) => namaSudahAda([o.nama], p.nama))?.id;
      return selesai(mentah, pengelola ? akses.sayaId : id);
    }
    case "tambah-menu":
      return selesai(
        await panggil("tambah_menu", {
          p_token,
          p_id: p.id,
          p_orang: p.orangId,
          p_nama: p.nama,
          p_harga: p.harga,
        }),
      );
    case "tandai":
      return selesai(await tandai(token, p.orangId, p.nominal));
    case "batalkan":
      return selesai(
        await panggil("batalkan_tanda", { p_token, p_orang: p.orangId }),
      );
    case "konfirmasi":
      return selesai(
        await panggil("konfirmasi_bayar", {
          p_token,
          p_hash_kelola,
          p_orang: p.orangId,
          p_nominal: p.nominal,
        }),
      );
    case "pilih-cara":
      return selesai(
        await panggil("pilih_cara", {
          p_token,
          p_hash_kelola,
          p_cara: p.cara.cara,
          p_orang: p.cara.cara === "dibebankan" ? p.cara.orangId : null,
        }),
      );
    case "pilih-nama": {
      const teman = awal.orang.some(
        ({ id }) => id === p.orangId && id !== awal.pembayarId,
      );
      if (p.orangId !== null && !teman) throw new GalatTagihan("tidak-ada");
      return selesai(awal, p.orangId ?? "");
    }
    case "hapus":
      await panggil("hapus_tagihan", { p_token, p_hash_kelola });
      return null;
  }
}
