import { expect, test } from "vitest";
import { bacaRupiah, formatRupiah } from "./rupiah";

test.each([
  [0, "Rp0"],
  [9_000, "Rp9.000"],
  [1_234_567, "Rp1.234.567"],
  [-8_000, "-Rp8.000"],
])("menulis %s sebagai %s", (nominal, teks) => {
  expect(formatRupiah(nominal)).toBe(teks);
});

test.each([
  ["", null],
  ["abc", null],
  ["87.000", 87_000],
  ["Rp 87.000", 87_000],
  ["0087", 87],
  ["0", 0],
])("membaca %j sebagai %s", (teks, nominal) => {
  expect(bacaRupiah(teks)).toBe(nominal);
});
