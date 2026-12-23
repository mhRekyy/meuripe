"use client";

import { useEffect, type RefObject } from "react";

/**
 * Menaikkan elemen yang menempel di bawah saat keyboard layar menutupinya.
 * Di Android cukup lewat `interactiveWidget`; ini terutama untuk Safari iOS.
 */
export function useDiAtasKeyboard(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const tampilan = window.visualViewport;
    if (!tampilan) return;
    const geser = () => {
      if (!ref.current) return;
      const tertutup =
        window.innerHeight - tampilan.height - tampilan.offsetTop;
      const perlu = tampilan.scale === 1 && tertutup > 80;
      ref.current.style.translate = perlu ? `0 ${-tertutup}px` : "";
    };
    tampilan.addEventListener("resize", geser);
    tampilan.addEventListener("scroll", geser);
    return () => {
      tampilan.removeEventListener("resize", geser);
      tampilan.removeEventListener("scroll", geser);
    };
  }, [ref]);
}
