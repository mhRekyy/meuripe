// Tes terhadap Supabase lokal. Jalankan dengan: npm run test:db
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, test } from "vitest";
import { ringkas, type DataTagihan, type Perintah } from "../tagihan";
import { database } from "./supabase";
import { hashToken } from "./token";
import {
  bacaTagihan,
  buatTagihan,
  jalankan,
  aksesDariKelola,
  type Akses,
} from "./tagihan-db";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Tes ini hanya boleh jalan di Supabase lokal.");
}

const publik = createClient(
  url,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false } },
);

const dibuat: string[] = [];

async function tagihanBaru(total = 87_000) {
  const { token, kelola } = await buatTagihan({
    nama: "Andi",
    total,
    infoBayar: "",
  });
  dibuat.push(token);
  const pembayar: Akses = { token, bukti: [hashToken(kelola)] };
  const lihat = async () => {
    const potret = await bacaTagihan(pembayar);
    if (potret.peran !== "pembayar") throw new Error("bukan pembayar");
    return potret.data;
  };
  const gabung = async (nama: string): Promise<Akses & { sayaId: string }> => {
    const id = randomUUID();
    await jalankan({ token }, { jenis: "tambah-orang", id, nama });
    return { token, sayaId: id };
  };
  const item = async (akses: Akses & { sayaId: string }, nama: string, harga: number) => {
    await jalankan(akses, {
      jenis: "tambah-menu",
      id: randomUUID(),
      orangId: akses.sayaId,
      nama,
      harga,
    });
    return (await lihat()).menu.find((m) => m.nama === nama && m.harga === harga)!;
  };
  return { token, kelola, pembayar, lihat, gabung, item };
}

const nominal = (data: DataTagihan, id: string) =>
  ringkas(data).orang.find((o) => o.id === id)!;

async function tongkrongan(token: string): Promise<string> {
  const { data } = await database()
    .from("tagihan")
    .select("tongkrongan_id")
    .eq("token_teman", token)
    .single();
  return data!.tongkrongan_id;
}

afterAll(async () => {
  for (const token of dibuat) {
    const { data } = await database()
      .from("tagihan")
      .select("id, tongkrongan_id")
      .eq("token_teman", token)
      .maybeSingle();
    if (!data) continue;
    await database().from("tagihan").delete().eq("id", data.id);
    await database().from("tongkrongan").delete().eq("id", data.tongkrongan_id);
  }
});

describe("akses", () => {
  test("kunci publik tidak bisa membaca, menulis, atau memanggil fungsi", async () => {
    const { token } = await tagihanBaru();
    for (const tabel of [
      "tongkrongan",
      "orang",
      "menu",
      "tagihan",
      "tagihan_orang",
      "tagihan_menu",
      "pesanan",
      "pelunasan",
      "pelunasan_rincian",
    ]) {
      const { data, error } = await publik.from(tabel).select("*");
      expect(data, tabel).toBeNull();
      expect(error?.code, tabel).toBe("42501");
    }
    const tulis = await publik.from("tongkrongan").insert({ nama: "x", token });
    expect(tulis.error?.code).toBe("42501");
    for (const [fungsi, isi] of [
      ["baca_tagihan", { p_token: token }],
      ["akses_dari_kelola", { p_hash_kelola: "x" }],
      ["baca_tongkrongan", { p_token: token }],
      ["ganti_kelola", { p_token: token, p_orang: randomUUID(), p_bukti: [], p_hash_baru: "x" }],
      ["ganti_link_tongkrongan", { p_token: token, p_bukti: [], p_token_baru: "x" }],
      ["setujui_impas", { p_token: token, p_orang: randomUUID(), p_lawan: randomUUID(), p_bukti: [], p_rincian: [], p_versi: 1 }],
      ["konfirmasi_saldo", { p_token: token, p_id: randomUUID(), p_bukti: [], p_versi: 1 }],
      ["hapus_tagihan", { p_token: token, p_hash_kelola: "x" }],
    ] as const) {
      const { data, error } = await publik.rpc(fungsi, isi);
      expect(data, fungsi).toBeNull();
      expect(error?.code, fungsi).toBe("42501");
    }
  });

  test("link teman hanya membuka data teman, token salah ditolak", async () => {
    const t = await tagihanBaru();
    const budi = await t.gabung("Budi");
    expect((await bacaTagihan({ token: t.token })).peran).toBe("teman");
    expect((await bacaTagihan({ ...budi, bukti: [hashToken(t.token)] })).peran).toBe("teman");
    expect((await bacaTagihan(t.pembayar)).peran).toBe("pembayar");
    expect(JSON.stringify(await bacaTagihan(t.pembayar))).not.toContain("hash");

    for (const token of ["x".repeat(32), "", "' or 1=1", t.kelola]) {
      await expect(bacaTagihan({ token })).rejects.toThrow("tidak-ada");
    }
    expect(await aksesDariKelola(t.kelola)).toMatchObject({ pembayar: "Andi" });
    expect(await aksesDariKelola(t.token)).toBeNull();
  });

  test("teman tidak bisa memakai hak pembayar atau mengubah orang lain", async () => {
    const t = await tagihanBaru();
    const budi = await t.gabung("Budi");
    const citra = await t.gabung("Citra");
    const kopi = await t.item(budi, "Kopi", 5_000);
    const { pembayarId } = await t.lihat();
    const lain = await tagihanBaru();

    const terlarang: Perintah[] = [
      { jenis: "hapus" },
      { jenis: "pilih-cara", cara: { cara: "ditanggung-pembayar" } },
      { jenis: "konfirmasi", orangId: budi.sayaId, nominal: 5_000 },
      { jenis: "ubah-jumlah", orangId: citra.sayaId, menuId: kopi.id, beda: 1 },
      { jenis: "ubah-jumlah", orangId: pembayarId, menuId: kopi.id, beda: 1 },
    ];
    for (const p of terlarang) {
      for (const bukti of [undefined, [hashToken(t.token)], [hashToken(lain.kelola)]]) {
        await expect(jalankan({ ...budi, bukti }, p)).rejects.toThrow("tidak-boleh");
      }
    }
    await expect(
      jalankan(budi, { jenis: "pilih-nama", orangId: pembayarId }),
    ).rejects.toThrow("tidak-ada");
    // Database juga menolak kalau pemeriksaan di server terlewat.
    for (const p_hash_kelola of ["", null, "0".repeat(64)]) {
      const { error } = await database().rpc("hapus_tagihan", {
        p_token: t.token,
        p_hash_kelola,
      });
      expect(error?.code).toBe("MR403");
    }
    expect((await t.lihat()).orang).toHaveLength(3);
  });
});

describe("pengisian bersamaan", () => {
  test("40 tap bersamaan dari dua orang tercatat semua", async () => {
    const t = await tagihanBaru();
    const budi = await t.gabung("Budi");
    const citra = await t.gabung("Citra");
    const kopi = await t.item(budi, "Kopi", 5_000);
    await Promise.all(
      Array.from({ length: 40 }, (_, i) => {
        const siapa = i % 2 ? budi : citra;
        return jalankan(siapa, {
          jenis: "ubah-jumlah",
          orangId: siapa.sayaId,
          menuId: kopi.id,
          beda: 1,
        });
      }),
    );
    const data = await t.lihat();
    expect(nominal(data, budi.sayaId).nominal).toBe(21 * 5_000);
    expect(nominal(data, citra.sayaId).nominal).toBe(20 * 5_000);
  });

  test("nama dan item yang sama bersamaan tidak menjadi ganda", async () => {
    const t = await tagihanBaru();
    const nama = await Promise.allSettled([t.gabung("Budi"), t.gabung(" budi ")]);
    expect(nama.filter((h) => h.status === "fulfilled")).toHaveLength(1);

    const citra = await t.gabung("Citra");
    const dimas = await t.gabung("Dimas");
    await Promise.all([t.item(citra, "Roti canai", 9_000), t.item(dimas, "Roti canai", 9_000)]);
    const data = await t.lihat();
    expect(data.menu).toHaveLength(1);
    expect(nominal(data, citra.sayaId).nominal).toBe(9_000);
    expect(nominal(data, dimas.sayaId).nominal).toBe(9_000);
  });

  test("konfirmasi bersamaan hanya tercatat sekali", async () => {
    const t = await tagihanBaru();
    const budi = await t.gabung("Budi");
    await t.item(budi, "Kopi", 5_000);
    await jalankan(budi, { jenis: "tandai", orangId: budi.sayaId, nominal: 5_000 });
    const konfirmasi = () =>
      jalankan(t.pembayar, { jenis: "konfirmasi", orangId: budi.sayaId, nominal: 5_000 });
    const hasil = await Promise.allSettled([konfirmasi(), konfirmasi(), konfirmasi()]);
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
    expect(nominal(await t.lihat(), budi.sayaId)).toMatchObject({
      status: "lunas",
      kelebihan: 0,
    });
  });
});

describe("tagihan", () => {
  test("nominal yang sudah berubah tidak bisa ditandai", async () => {
    const t = await tagihanBaru();
    const budi = await t.gabung("Budi");
    const kopi = await t.item(budi, "Kopi", 5_000);
    await jalankan(budi, { jenis: "ubah-jumlah", orangId: budi.sayaId, menuId: kopi.id, beda: 1 });
    await expect(
      jalankan(budi, { jenis: "tandai", orangId: budi.sayaId, nominal: 5_000 }),
    ).rejects.toThrow("berubah");
  });

  test("harga menu berubah: pesanan dan tagihan lama tetap", async () => {
    const t = await tagihanBaru();
    const budi = await t.gabung("Budi");
    const lama = await t.item(budi, "Kopi", 5_000);
    const id = await tongkrongan(t.token);

    await database().from("menu").update({ harga: 7_000 }).eq("tongkrongan_id", id);
    let data = await t.lihat();
    expect(data.menu).toEqual([lama]);
    expect(nominal(data, budi.sayaId).nominal).toBe(5_000);

    // Nama yang sama dengan harga baru jadi item terpisah di tagihan ini.
    await t.item(budi, "kopi", 8_000);
    data = await t.lihat();
    expect(nominal(data, budi.sayaId).nominal).toBe(13_000);
    const { data: menu } = await database()
      .from("menu")
      .select("harga")
      .eq("tongkrongan_id", id);
    expect(menu).toEqual([{ harga: 8_000 }]);
  });

  test("selisih dibebankan, lalu tagihan dihapus lewat link kelola", async () => {
    const t = await tagihanBaru(20_000);
    const budi = await t.gabung("Budi");
    await t.item(budi, "Kopi", 5_000);
    await jalankan(t.pembayar, {
      jenis: "pilih-cara",
      cara: { cara: "dibebankan", orangId: budi.sayaId },
    });
    const potret = await bacaTagihan(budi);
    expect(potret.peran === "teman" && potret.data.saya?.tambahan).toBe(15_000);

    const id = await tongkrongan(t.token);
    expect(await jalankan(t.pembayar, { jenis: "hapus" })).toBeNull();
    await expect(bacaTagihan(t.pembayar)).rejects.toThrow("tidak-ada");
    await database().from("tongkrongan").delete().eq("id", id);
  });

  test("item dari tagihan lain ditolak", async () => {
    const [a, b] = [await tagihanBaru(), await tagihanBaru()];
    const budi = await a.gabung("Budi");
    const eko = await b.gabung("Eko");
    const kopi = await b.item(eko, "Kopi", 5_000);
    await expect(
      jalankan(budi, { jenis: "ubah-jumlah", orangId: budi.sayaId, menuId: kopi.id, beda: 1 }),
    ).rejects.toThrow("tidak-ada");
  });
});

test("layar lain mendapat sinyal berisi nomor versi saja", async () => {
  const t = await tagihanBaru();
  const { kanal, versi } = await bacaTagihan(t.pembayar);
  const diterima: Record<string, unknown>[] = [];
  await new Promise<void>((tersambung) => {
    publik
      .channel(`tongkrongan:${kanal}`)
      .on("broadcast", { event: "berubah" }, ({ payload }) => diterima.push(payload))
      .subscribe((status) => status === "SUBSCRIBED" && tersambung());
  });
  // Sambungan pertama bisa melewatkan perubahan awal, jadi dicoba beberapa kali.
  for (let i = 0; i < 10 && diterima.length === 0; i++) {
    await t.gabung(`Teman ${i}`);
    await new Promise((lanjut) => setTimeout(lanjut, 1_000));
  }
  await publik.removeAllChannels();

  expect(diterima.length).toBeGreaterThan(0);
  expect(diterima[0].versi).toBeGreaterThan(versi);
  // "id" ditambahkan Supabase: nomor acak untuk sinyalnya, bukan data tagihan.
  expect(Object.keys(diterima[0]).sort()).toEqual(["id", "versi"]);
}, 20_000);
