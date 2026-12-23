import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Home from "./page";

test("halaman awal menampilkan nama produk dan tagline", () => {
  const html = renderToStaticMarkup(<Home />);

  expect(html).toContain("Meuripé");
  expect(html).toContain("Bayarin dulu, beres belakangan.");
});
