"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useDiAtasKeyboard } from "@/lib/di-atas-keyboard";
import { Tombol } from "./tombol";

/** Panel dari bawah di HP, dialog di tengah pada layar lebar. */
export function Panel({
  judul,
  buka,
  onTutup,
  children,
}: {
  judul: string;
  buka: boolean;
  onTutup: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useDiAtasKeyboard(ref);

  useEffect(() => {
    const dialog = ref.current;
    if (buka && !dialog?.open) dialog?.showModal();
    if (!buka && dialog?.open) dialog.close();
  }, [buka]);

  return (
    <dialog
      ref={ref}
      className="panel"
      aria-label={judul}
      onClose={onTutup}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const kotak = e.currentTarget.getBoundingClientRect();
        const diLuar =
          e.clientY < kotak.top ||
          e.clientY > kotak.bottom ||
          e.clientX < kotak.left ||
          e.clientX > kotak.right;
        if (diLuar) onTutup();
      }}
    >
      <h2 className="mb-6 font-judul text-judul font-bold wrap-anywhere">
        {judul}
      </h2>
      {children}
      <Tombol jenis="teks" className="mt-2 w-full" onClick={onTutup}>
        Batal
      </Tombol>
    </dialog>
  );
}
