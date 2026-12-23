// Tes terhadap Supabase lokal. Jalankan dengan: npm run test:db
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, test } from "vitest";
import { ringkas } from "../tagihan";
import { database } from "./supabase";
import {
  aksesDariKelola,
  bacaTagihan,
  buatTagihan,
  jalankan,
  type AksesKelola,
} from "./tagihan-db";
import { hashToken } from "./token";
import { bacaTongkrongan, jalankanSaldo, tambahTagihan } from "./tongkrongan-db";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Tes ini hanya boleh jalan di Supabase lokal.");
}

const dibuat: string[] = [];
type Tagihan = { kelola: string; akses: AksesKelola };

async function bukaTongkrongan(): Promise<Tagihan> {
  const { kelola } = await buatTagihan({ nama: "Andi", total: 87_000, infoBayar: "" });
  const akses = (await aksesDariKelola(kelola))!;
  dibuat.push(akses.tongkrongan);
  return { kelola, akses };
}

const isiTagihan = async ({ kelola, akses }: Tagihan) => {
  const potret = await bacaTagihan({ token: akses.token, kelola });
  if (potret.peran !== "pembayar") throw new Error("bukan pembayar");
  return potret.data;
};

/** Teman bergabung lewat link teman, lalu memesan satu item. */
async function pesan({ akses: { token } }: Tagihan, nama: string, harga: number) {
  const hasil = await jalankan({ token }, { jenis: "tambah-orang", id: randomUUID(), nama });
  const saya = { token, sayaId: hasil!.sayaId! };
  await jalankan(saya, {
    jenis: "tambah-menu",
    id: randomUUID(),
    orangId: saya.sayaId,
    nama: `Item ${harga}`,
    harga,
  });
  return saya;
}

/** Contoh wajib: Budi berutang 23.000 ke Andi, Andi berutang 15.000 ke Budi. */
async function contoh() {
  const milikAndi = await bukaTongkrongan();
  const token = milikAndi.akses.tongkrongan;
  const budi = await pesan(milikAndi, "Budi", 23_000);
  const milikBudi = await tambahTagihan(
    { token, bukti: [] },
    { nama: "budi", total: 50_000, infoBayar: "" },
  );
  const andi = await pesan(milikBudi, "Andi", 15_000);
  return {
    token,
    milikAndi,
    milikBudi,
    andi,
    budi,
    umum: { token, bukti: [] },
    aksesAndi: { token, bukti: [hashToken(milikAndi.kelola)] },
    aksesBudi: { token, bukti: [hashToken(milikBudi.kelola)] },
    tandai: {
      jenis: "tandai",
      dari: budi.sayaId,
      ke: andi.sayaId,
      nominal: 8_000,
    } as const,
  };
}

afterAll(async () => {
  for (const token of dibuat) {
    const { data } = await database()
      .from("tongkrongan")
      .select("id")
      .eq("token", token)
      .single();
    const id = data!.id;
    await database().from("pelunasan").delete().eq("tongkrongan_id", id);
    await database().from("tagihan").delete().eq("tongkrongan_id", id);
    await database().from("tongkrongan").delete().eq("id", id);
  }
});

describe("tagihan berikutnya", () => {
  test("orang dan menu langganan terpakai lagi dengan harga terbaru", async () => {
    const c = await contoh();
    const awal = await isiTagihan(c.milikAndi);
    const kedua = await isiTagihan(c.milikBudi);
    expect(kedua.pembayarId).toBe(c.budi.sayaId);
    expect(c.andi.sayaId).toBe(awal.pembayarId);
    expect(kedua.menu.map((m) => m.nama)).toContain("Item 23000");

    // Citra baru ikut di tagihan kedua, jadi tinggal dipilih di tagihan pertama.
    await pesan(c.milikBudi, "Citra", 1_000);
    expect((await isiTagihan(c.milikAndi)).kenalan.map((o) => o.nama)).toEqual(["Citra"]);
  });

  test("nama yang pernah bayarin wajib dibuktikan dengan link kelolanya", async () => {
    const c = await contoh();
    const baru = { nama: " ANDI ", total: 1_000, infoBayar: "" };
    for (const akses of [c.umum, c.aksesBudi, { ...c.umum, bukti: [hashToken(c.token)] }]) {
      await expect(tambahTagihan(akses, baru)).rejects.toThrow("tidak-boleh");
    }
    const { akses } = await tambahTagihan(c.aksesAndi, baru);
    expect(akses.pembayarId).toBe(c.andi.sayaId);
  });
});

describe("pelunasan saldo", () => {
  test("23.000 dan 15.000 jadi 8.000, lalu penerima mengonfirmasi", async () => {
    const c = await contoh();
    const sebelum = [await isiTagihan(c.milikAndi), await isiTagihan(c.milikBudi)];
    let { data } = await jalankanSaldo(c.umum, c.tandai);
    expect(data.saldo).toMatchObject([
      { dari: c.budi.sayaId, ke: c.andi.sayaId, nominal: 8_000, sayaPenerima: false },
    ]);
    const konfirmasi = {
      jenis: "konfirmasi",
      id: data.saldo[0].menungguId!,
      nominal: 8_000,
    } as const;

    for (const akses of [c.umum, c.aksesBudi]) {
      await expect(jalankanSaldo(akses, konfirmasi)).rejects.toThrow("tidak-boleh");
    }
    const hasil = await Promise.allSettled(
      [1, 2, 3].map(() => jalankanSaldo(c.aksesAndi, konfirmasi)),
    );
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);

    ({ data } = await bacaTongkrongan(c.umum));
    expect(data.saldo).toEqual([]);
    expect(data.lunas).toHaveLength(1);
    expect(data.lunas[0].rincian.map((r) => r.nominal)).toEqual([23_000, 15_000]);

    // Tagihan asli sama persis, kecuali catatan bahwa sisanya lunas lewat saldo.
    const sesudah = [await isiTagihan(c.milikAndi), await isiTagihan(c.milikBudi)];
    const tanpaCatatan = (t: (typeof sebelum)[number]) => ({
      ...t,
      orang: t.orang.map((o) => ({ ...o, lewatSaldo: 0 })),
    });
    expect(sesudah.map(tanpaCatatan)).toEqual(sebelum);
    expect(ringkas(sesudah[0]).orang[1]).toMatchObject({ status: "lunas", lewatSaldo: 23_000 });

    await expect(
      jalankan({ token: c.milikAndi.akses.token, kelola: c.milikAndi.kelola }, { jenis: "hapus" }),
    ).rejects.toThrow("sudah-dilunasi");
  });

  test("saldo yang berubah sejak ditandai tidak bisa dikonfirmasi", async () => {
    const c = await contoh();
    const { data } = await jalankanSaldo(c.umum, c.tandai);
    const id = data.saldo[0].menungguId!;
    await jalankan(c.budi, {
      jenis: "tambah-menu",
      id: randomUUID(),
      orangId: c.budi.sayaId,
      nama: "Teh",
      harga: 2_000,
    });
    for (const nominal of [8_000, 10_000]) {
      await expect(
        jalankanSaldo(c.aksesAndi, { jenis: "konfirmasi", id, nominal }),
      ).rejects.toThrow("berubah");
    }
    await expect(jalankanSaldo(c.umum, c.tandai)).rejects.toThrow("berubah");
    const baru = await jalankanSaldo(c.umum, { ...c.tandai, nominal: 10_000 });
    expect(baru.data.saldo[0]).toMatchObject({ nominal: 10_000, tandaBasi: false });
  });

  test("pembayaran tagihan yang menunggu menahan pelunasan", async () => {
    const c = await contoh();
    await jalankan(c.budi, { jenis: "tandai", orangId: c.budi.sayaId, nominal: 23_000 });
    await expect(jalankanSaldo(c.umum, c.tandai)).rejects.toThrow("terhalang");
  });

  test("tanda bisa dibatalkan, dan tidak bisa diubah dari tongkrongan lain", async () => {
    const [c, lain] = [await contoh(), await contoh()];
    const { data } = await jalankanSaldo(c.umum, c.tandai);
    const id = data.saldo[0].menungguId!;
    await jalankanSaldo(lain.umum, { jenis: "batalkan", id });
    expect((await bacaTongkrongan(c.umum)).data.saldo[0].menungguId).toBe(id);
    const { data: batal } = await jalankanSaldo(c.umum, { jenis: "batalkan", id });
    expect(batal.saldo[0].menungguId).toBeNull();
  });

  test("tagihan yang baru ditandai masih bisa dihapus, tandanya ikut batal", async () => {
    const c = await contoh();
    await jalankanSaldo(c.umum, c.tandai);
    await jalankan(
      { token: c.milikBudi.akses.token, kelola: c.milikBudi.kelola },
      { jenis: "hapus" },
    );
    const { data } = await bacaTongkrongan(c.umum);
    expect(data.saldo).toMatchObject([{ nominal: 23_000, menungguId: null, tandaBasi: false }]);
  });

  test("token salah ditolak dan hash kelola tidak ikut keluar", async () => {
    const c = await contoh();
    for (const token of ["", "x".repeat(32), c.milikAndi.akses.token, c.milikAndi.kelola]) {
      await expect(bacaTongkrongan({ token, bukti: [] })).rejects.toThrow("tidak-ada");
    }
    const teks = JSON.stringify(await bacaTongkrongan(c.aksesAndi));
    expect(teks).not.toContain(hashToken(c.milikAndi.kelola));
    // Link teman tidak membocorkan link tongkrongan.
    expect(JSON.stringify(await bacaTagihan(c.budi))).not.toContain(c.token);
  });
});
