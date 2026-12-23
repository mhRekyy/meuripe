"use client";

import { useSyncExternalStore } from "react";

/** Asal alamat hanya diketahui di browser. */
export function useAsal(): string {
  return useSyncExternalStore(
    () => () => {},
    () => location.origin,
    () => "",
  );
}
