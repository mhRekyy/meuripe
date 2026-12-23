"use client";

import { MotionConfig, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { gerak } from "@/lib/gerak";

/** Makin besar, makin jauh dari beranda. */
function kedalaman(jalur: string): number {
  if (jalur === "/") return 0;
  if (jalur.endsWith("/ringkasan")) return 4;
  if (jalur.startsWith("/t/")) return 3;
  return jalur.startsWith("/g/") && jalur.endsWith("/buat") ? 2 : 1;
}

/** Layar masuk dari kanan saat maju dan dari kiri saat mundur. */
export function PerpindahanLayar({ children }: { children: ReactNode }) {
  const jalur = usePathname();
  const [terakhir, setTerakhir] = useState({ jalur, arah: 0 });
  if (terakhir.jalur !== jalur) {
    setTerakhir({
      jalur,
      arah: Math.sign(kedalaman(jalur) - kedalaman(terakhir.jalur)),
    });
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={jalur}
        className="flex flex-1 flex-col"
        initial={
          terakhir.arah === 0 ? false : { opacity: 0, x: terakhir.arah * 32 }
        }
        animate={{ opacity: 1, x: 0 }}
        transition={gerak.layar}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
