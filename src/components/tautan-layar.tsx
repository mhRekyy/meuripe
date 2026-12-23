"use client";

import type { ComponentProps } from "react";

/**
 * Pindah antar layar satu tagihan tanpa memuat ulang datanya. Tetap tautan biasa,
 * jadi bisa dibuka di tab baru.
 */
export function TautanLayar({
  href,
  ...props
}: Omit<ComponentProps<"a">, "onClick"> & { href: string }) {
  return (
    <a
      href={href}
      {...props}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        pindahLayar(href);
      }}
    />
  );
}

export function pindahLayar(href: string) {
  window.history.pushState(null, "", href);
  window.scrollTo(0, 0);
}
