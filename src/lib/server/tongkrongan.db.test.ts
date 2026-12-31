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
} from "./tagihan-db";
import { hashToken } from "./token";
import {
  bacaTongkrongan,
  gantiKelola,
  gantiLinkTongkrongan,
  jalankanSaldo,
  tambahTagihan,
} from "./tongkrongan-db";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Tes ini hanya boleh jalan di Supabase lokal.");
}

const dibuat: string[] = [];
type Tagihan = { token: string; kelola: string };

async function bukaTongkrongan() {
  const { token, kelola } = await buatTagihan({ nama: "Andi", total: 87_000, infoBayar: "" });
  const akses = (await aksesDariKelola(kelola))!;
  dibuat.push(akses.tongkrongan);
  return { token, kelola, tongkrongan: akses.tongkrongan };
}

const pembayar = ({ token, kelola }: Tagihan) => ({
  token,
  bukti: [hashToken(kelola)],
});

const isiTagihan = async (tagihan: Tagihan) => {
  const potret = await bacaTagihan(pembayar(tagihan));
  if (potret.peran !== "pembayar") throw new Error("bukan pembayar");
  return potret.data;
};

/** Teman bergabung lewat link teman, lalu memesan satu item. */
async function pesan({ token }: Tagihan, nama: string, harga: number) {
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
async function contoh(hargaAndi = 15_000) {
  const milikAndi = await bukaTongkrongan();
  const token = milikAndi.tongkrongan;
  const budi = await pesan(milikAndi, "Budi", 23_000);
  const baru = await tambahTagihan(
    { token, bukti: [] },
    { nama: "budi", total: 50_000, infoBayar: "" },
  );
  const milikBudi = { token: baru.token, kelola: baru.kelola! };
  const andi = await pesan(milikBudi, "Andi", hargaAndi);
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
  for (const token of dibuat.filter((t) => t !== "")) {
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
    const kedua = await tambahTagihan(c.aksesAndi, baru);
    expect(kedua.pembayarId).toBe(c.andi.sayaId);
    // Link kelola yang sama membuka tagihan baru, jadi tidak ada link kedua.
    expect(kedua.kelola).toBeNull();
    const potret = await bacaTagihan({ token: kedua.token, bukti: c.aksesAndi.bukti });
    expect(potret.peran).toBe("pembayar");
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
      jalankan(pembayar(c.milikAndi), { jenis: "hapus" }),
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
    await jalankan(pembayar(c.milikBudi), { jenis: "hapus" });
    const { data } = await bacaTongkrongan(c.umum);
    expect(data.saldo).toMatchObject([{ nominal: 23_000, menungguId: null, tandaBasi: false }]);
  });

  test("token salah ditolak dan hash kelola tidak ikut keluar", async () => {
    const c = await contoh();
    for (const token of ["", "x".repeat(32), c.milikAndi.token, c.milikAndi.kelola]) {
      await expect(bacaTongkrongan({ token, bukti: [] })).rejects.toThrow("tidak-ada");
    }
    const teks = JSON.stringify(await bacaTongkrongan(c.aksesAndi));
    expect(teks).not.toContain(hashToken(c.milikAndi.kelola));
    // Link teman tidak membocorkan link tongkrongan.
    expect(JSON.stringify(await bacaTagihan(c.budi))).not.toContain(c.token);
  });
});

describe("saldo impas", () => {
  test("baru tertutup setelah kedua pihak setuju, dan tagihan asli tetap", async () => {
    const c = await contoh(23_000);
    const sebelum = [await isiTagihan(c.milikAndi), await isiTagihan(c.milikBudi)];
    const andi = { jenis: "setujui-impas", orang: c.andi.sayaId, lawan: c.budi.sayaId } as const;
    const budi = { jenis: "setujui-impas", orang: c.budi.sayaId, lawan: c.andi.sayaId } as const;

    // Tidak bisa menyetujui atas nama orang lain.
    for (const [akses, p] of [[c.umum, andi], [c.aksesBudi, andi], [c.aksesAndi, budi]] as const) {
      await expect(jalankanSaldo(akses, p)).rejects.toThrow("tidak-boleh");
    }
    await jalankanSaldo(c.aksesAndi, andi);
    let { data } = await jalankanSaldo(c.aksesAndi, andi);
    expect(data.lunas).toEqual([]);
    expect(data.saldo[0]).toMatchObject({ nominal: 0, setuju: [c.andi.sayaId] });

    // Persetujuan hanya bisa dibatalkan salah satu pihaknya.
    const id = data.saldo[0].menungguId!;
    await expect(jalankanSaldo(c.umum, { jenis: "batalkan", id })).rejects.toThrow("tidak-boleh");

    ({ data } = await jalankanSaldo(c.aksesBudi, budi));
    expect(data.saldo).toEqual([]);
    expect(data.lunas).toHaveLength(1);
    expect(data.lunas[0]).toMatchObject({ nominal: 0 });
    expect(data.lunas[0].rincian.map((r) => r.nominal)).toEqual([23_000, 23_000]);
    expect(data.tagihan.every((t) => t.status !== "belum-lunas")).toBe(true);

    const sesudah = [await isiTagihan(c.milikAndi), await isiTagihan(c.milikBudi)];
    expect(
      sesudah.map((t) => ({ ...t, orang: t.orang.map((o) => ({ ...o, lewatSaldo: 0 })) })),
    ).toEqual(sebelum);
  });

  test("dua persetujuan bersamaan menutup tepat sekali", async () => {
    const c = await contoh(23_000);
    const [a, b] = [c.andi.sayaId, c.budi.sayaId];
    await Promise.all([
      jalankanSaldo(c.aksesAndi, { jenis: "setujui-impas", orang: a, lawan: b }),
      jalankanSaldo(c.aksesBudi, { jenis: "setujui-impas", orang: b, lawan: a }),
    ]);
    const { data } = await bacaTongkrongan(c.umum);
    expect(data.lunas).toHaveLength(1);
    expect(data.saldo).toEqual([]);
  });

  test("asal utang berubah: persetujuan lama tidak berlaku", async () => {
    const c = await contoh(23_000);
    const [a, b] = [c.andi.sayaId, c.budi.sayaId];
    await jalankanSaldo(c.aksesAndi, { jenis: "setujui-impas", orang: a, lawan: b });
    for (const saya of [c.andi, c.budi]) {
      const item = { jenis: "tambah-menu", id: randomUUID(), orangId: saya.sayaId } as const;
      await jalankan(saya, { ...item, nama: "Teh", harga: 5_000 });
    }
    const { data } = await jalankanSaldo(c.aksesBudi, { jenis: "setujui-impas", orang: b, lawan: a });
    expect(data.lunas).toEqual([]);
    expect(data.saldo[0]).toMatchObject({ nominal: 0, setuju: [b] });
  });

  test("saldo yang tidak impas tidak bisa ditutup, juga langsung di database", async () => {
    const c = await contoh();
    const [a, b] = [c.andi.sayaId, c.budi.sayaId];
    await expect(
      jalankanSaldo(c.aksesAndi, { jenis: "setujui-impas", orang: a, lawan: b }),
    ).rejects.toThrow("berubah");

    const impas = await contoh(23_000);
    const { data } = await jalankanSaldo(impas.aksesAndi, {
      jenis: "setujui-impas",
      orang: impas.andi.sayaId,
      lawan: impas.budi.sayaId,
    });
    const { error } = await database()
      .from("pelunasan")
      .update({ dikonfirmasi: new Date().toISOString() })
      .eq("id", data.saldo[0].menungguId!);
    expect(error?.code).toBe("23514");
  });
});

describe("mengganti link", () => {
  test("link kelola: yang lama mati, yang baru membuka semua tagihannya", async () => {
    const c = await contoh();
    for (const akses of [c.umum, c.aksesBudi]) {
      await expect(gantiKelola(akses, c.andi.sayaId)).rejects.toThrow("tidak-boleh");
    }
    const baru = await gantiKelola(c.aksesAndi, c.andi.sayaId);
    expect(await aksesDariKelola(c.milikAndi.kelola)).toBeNull();
    expect((await bacaTagihan(pembayar(c.milikAndi))).peran).toBe("teman");
    expect((await bacaTagihan(pembayar({ ...c.milikAndi, kelola: baru }))).peran).toBe("pembayar");
    await expect(gantiKelola(c.aksesAndi, c.andi.sayaId)).rejects.toThrow("tidak-boleh");
    // Link kelola orang lain tidak ikut mati.
    expect((await bacaTagihan(pembayar(c.milikBudi))).peran).toBe("pembayar");
  });

  test("link tongkrongan: link teman ikut diganti, data dan akses kelola tetap", async () => {
    const c = await contoh();
    await expect(gantiLinkTongkrongan(c.umum)).rejects.toThrow("tidak-boleh");
    const sebelum = await bacaTongkrongan(c.aksesAndi);
    const token = await gantiLinkTongkrongan(c.aksesAndi);
    dibuat.push(token);
    dibuat[dibuat.indexOf(c.token)] = "";

    await expect(bacaTongkrongan(c.umum)).rejects.toThrow("tidak-ada");
    for (const t of [c.milikAndi, c.milikBudi]) {
      await expect(bacaTagihan({ token: t.token })).rejects.toThrow("tidak-ada");
    }
    const { data, kanal } = await bacaTongkrongan({ token, bukti: c.aksesAndi.bukti });
    expect(kanal).not.toBe(sebelum.kanal);
    expect(data.saldo).toEqual(sebelum.data.saldo);
    expect(new Set(data.tagihan.map((t) => t.token)).size).toBe(2);
    for (const t of data.tagihan) expect(t.token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect((await aksesDariKelola(c.milikAndi.kelola))?.tongkrongan).toBe(token);
  });
});

test("link kelola yang dimatikan migration tidak bisa diambil alih", async () => {
  const c = await contoh();
  await database().from("orang").update({ hash_kelola: null }).eq("id", c.andi.sayaId);
  const potret = await bacaTagihan(pembayar(c.milikAndi));
  expect(potret.peran).toBe("teman");
  await expect(
    tambahTagihan(c.umum, { nama: "Andi", total: 1_000, infoBayar: "" }),
  ).rejects.toThrow("tidak-boleh");
});

test("paling banyak 20 tagihan per tongkrongan dalam 24 jam", async () => {
  const c = await contoh();
  const baru = { nama: "Andi", total: 1_000, infoBayar: "" };
  // Sudah ada dua dari contoh. Yang dikirim bersamaan juga tidak boleh lolos.
  const hasil = await Promise.allSettled(
    Array.from({ length: 21 }, () => tambahTagihan(c.aksesAndi, baru)),
  );
  const ditolak = hasil.filter((h) => h.status === "rejected");
  expect(ditolak).toHaveLength(3);
  for (const h of ditolak) expect(String(h.reason)).toContain("terlalu-banyak");

  // Tagihan kemarin tidak dihitung, dan tongkrongan lain tidak ikut terblokir.
  const { data } = await bacaTongkrongan(c.umum);
  expect(data.tagihan).toHaveLength(20);
  await database()
    .from("tagihan")
    .update({ dibuat: new Date(Date.now() - 25 * 3_600_000).toISOString() })
    .eq("id", data.tagihan[0].id);
  await tambahTagihan(c.aksesAndi, baru);
  await contoh();
});
