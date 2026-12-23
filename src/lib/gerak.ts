/** Token gerak untuk Motion. Satuan detik, sejalan dengan durasi di globals.css. */
export const gerak = {
  masuk: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
  keluar: { duration: 0.15, ease: [0.23, 1, 0.32, 1] },
  blok: { duration: 0.25, ease: [0.23, 1, 0.32, 1] },
  layar: { duration: 0.22, ease: [0.23, 1, 0.32, 1] },
  /** Centang tergambar saat semua lunas. Jeda ditambah durasi maksimal 600ms. */
  centang: { duration: 0.3, ease: [0.23, 1, 0.32, 1] },
} as const;

export const DURASI_ANGKA_MS = 200;
