import { expect, test, vi } from "vitest";
import { ambilKelola, salinKelola } from "./kelola-dari-link";

const kelola = `kelola_${"r".repeat(32)}`;

test("token diambil dan langsung dihapus dari alamat", () => {
  const replaceState = vi.fn();
  const lokasi = { hash: `#${kelola}`, pathname: "/kelola" };
  expect(ambilKelola(lokasi, { replaceState })).toBe(kelola);
  expect(replaceState).toHaveBeenCalledWith(null, "", "/kelola");
});

test("isi yang salah ditolak, tetapi tetap dihapus dari alamat", () => {
  const replaceState = vi.fn();
  expect(ambilKelola({ hash: "#x", pathname: "/kelola" }, { replaceState })).toBeNull();
  expect(replaceState).toHaveBeenCalledOnce();
  expect(ambilKelola({ hash: "", pathname: "/kelola" }, { replaceState })).toBeNull();
  expect(replaceState).toHaveBeenCalledOnce();
});

test("salin link: hasilnya bisa dibuka lagi, dan kegagalan dilaporkan", async () => {
  const writeText = vi.fn(async () => {});
  expect(await salinKelola("https://meuripe.test", kelola, { writeText })).toBe(true);
  expect(writeText).toHaveBeenCalledWith(`https://meuripe.test/kelola#${kelola}`);
  const ditolak = { writeText: () => Promise.reject(new Error("ditolak")) };
  expect(await salinKelola("https://meuripe.test", kelola, ditolak)).toBe(false);
  expect(await salinKelola("https://meuripe.test", kelola, undefined)).toBe(false);
});
