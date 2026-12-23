"use client";

import { useRef, type ReactNode } from "react";
import { useDiAtasKeyboard } from "@/lib/di-atas-keyboard";

/** Aksi utama yang menempel di bawah layar, mudah dijangkau jempol. */
export function BilahAksi({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDiAtasKeyboard(ref);
  return (
    <div
      ref={ref}
      className={`sticky bottom-0 z-10 mt-auto bg-latar pt-4 pb-[max(var(--spacing-sisi),env(safe-area-inset-bottom))] ${className}`}
    >
      {children}
    </div>
  );
}
