/**
 * Konteks UI lintas-halaman.
 *
 * State yang dipakai bersama oleh kanvas 3D dan panel samping — sorotan
 * sirkuit, item yang sedang diinspeksi, hover — dulu hidup sebagai belasan
 * `useState` di satu komponen App raksasa. Begitu halaman dipecah, state ini
 * perlu rumah sendiri supaya kanvas dan panel tetap bicara satu bahasa.
 *
 * Yang TIDAK masuk sini: data twin (itu milik `store.ts`). Hanya state
 * tampilan.
 */
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import {
  catatAksiLatihan, mulaiSesiLatihan, selesaikanSesiLatihan,
  type Ruangan, type SesiLatihan,
} from '@sigap/shared';
import type { ItemInspeksi } from './InspeksiMep.tsx';
import type { KontrolVirtual, SudutDollhouse } from './Kamera.tsx';

interface NilaiUi {
  /** Sirkuit yang disorot di 3D dan di panel (satu sumber kebenaran). */
  sirkuitTersorot: string | null;
  setSirkuitTersorot: (id: string | null) => void;
  /** Item MEP yang dibuka detailnya (modal inspeksi). */
  itemInspeksi: ItemInspeksi | null;
  setItemInspeksi: (i: ItemInspeksi | null) => void;
  /** Item yang sedang di-hover kursor (tooltip ringan). */
  itemHover: ItemInspeksi | null;
  setItemHover: (i: ItemInspeksi | null) => void;

  ruanganTerdeteksi: Ruangan | null;
  setRuanganTerdeteksi: (r: Ruangan | null) => void;
  kontrolVirtual: KontrolVirtual;
  setKontrol: (k: keyof KontrolVirtual, v: boolean) => void;
  sudutDollhouse: SudutDollhouse | null;
  pakaiSudut: (s: SudutDollhouse) => void;

  /** Mode Teknis: menampilkan kode fitur, istilah SNI/PUIL, dan panel ahli. */
  modeTeknis: boolean;
  setModeTeknis: (v: boolean) => void;

  /** Tampilan Layar Penuh 3D Perumahan & Unit Rumah */
  layarPenuh: boolean;
  setLayarPenuh: (v: boolean) => void;
  toggleLayarPenuh: () => void;

  toast: string | null;
  beriToast: (pesan: string) => void;

  /**
   * F038 — sesi latihan darurat. Tinggal di sini, bukan di satu halaman,
   * supaya latihan yang sedang berjalan tidak hilang saat pengguna pindah
   * halaman di tengah evakuasi.
   */
  sesiLatihan: SesiLatihan | null;
  mulaiLatihan: (unitId: string) => void;
  aksiLatihan: (jenis: AksiLatihan) => void;
  selesaiLatihan: () => void;
  peringatanFatal: string | null;
  tutupPeringatanFatal: () => void;
}

export type AksiLatihan =
  | 'evakuasi_pintu_depan' | 'evakuasi_pintu_belakang'
  | 'buka_ventilasi' | 'nyalakan_sakelar';

const Konteks = createContext<NilaiUi | null>(null);

export function PenyediaUi({ children }: { children: ReactNode }) {
  const [sirkuitTersorot, setSirkuitTersorot] = useState<string | null>(null);
  const [itemInspeksi, setItemInspeksi] = useState<ItemInspeksi | null>(null);
  const [itemHover, setItemHover] = useState<ItemInspeksi | null>(null);
  const [ruanganTerdeteksi, setRuanganTerdeteksi] = useState<Ruangan | null>(null);
  const [kontrolVirtual, setKontrolVirtual] = useState<KontrolVirtual>({});
  const [sudutDollhouse, setSudutDollhouse] = useState<SudutDollhouse | null>(null);
  const [modeTeknis, setModeTeknis] = useState(false);
  const [layarPenuh, setLayarPenuh] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const jamToast = useRef<number | null>(null);
  const [sesiLatihan, setSesiLatihan] = useState<SesiLatihan | null>(null);
  const [peringatanFatal, setPeringatanFatal] = useState<string | null>(null);

  const toggleLayarPenuh = useCallback(() => {
    setLayarPenuh((prev) => {
      const next = !prev;
      if (next) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && layarPenuh) {
        setLayarPenuh(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleLayarPenuh();
      } else if (e.key === 'Escape' && layarPenuh) {
        e.preventDefault();
        setLayarPenuh(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [layarPenuh, toggleLayarPenuh]);

  const setKontrol = useCallback((k: keyof KontrolVirtual, v: boolean) => {
    setKontrolVirtual((p) => ({ ...p, [k]: v }));
  }, []);

  // Sudut dollhouse adalah perintah sekali-jalan: kamera dianimasikan ke sana
  // lalu nilainya dikosongkan supaya pengguna tetap bisa memutar manual.
  const pakaiSudut = useCallback((s: SudutDollhouse) => {
    setSudutDollhouse(s);
    window.setTimeout(() => setSudutDollhouse(null), 350);
  }, []);

  const beriToast = useCallback((pesan: string) => {
    setToast(pesan);
    if (jamToast.current) window.clearTimeout(jamToast.current);
    jamToast.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const mulaiLatihan = useCallback((unitId: string) => {
    setSesiLatihan(mulaiSesiLatihan(unitId, 'skenario-latihan-gas-01', 'gas_lpg'));
  }, []);

  const aksiLatihan = useCallback((jenis: AksiLatihan) => {
    setSesiLatihan((sesi) => {
      if (!sesi) return sesi;
      const next = catatAksiLatihan(sesi, { ts: Date.now(), jenis });
      if (next.kesalahanFatalMenyalakanSakelarGas) {
        setPeringatanFatal(
          'Penghuni menyalakan sakelar listrik saat kebocoran gas. Percikan kontak '
          + 'sakelar dapat menyulut uap gas yang sudah memenuhi ruangan.',
        );
      }
      return next;
    });
  }, []);

  const selesaiLatihan = useCallback(() => {
    setSesiLatihan((sesi) => {
      if (!sesi) return null;
      const h = selesaikanSesiLatihan(sesi);
      setToast(
        `Latihan selesai — respons ${h.waktuResponsDetik} detik lewat ${h.ruteEvakuasi}. `
        + (h.lulus ? 'Lulus.' : 'Tidak lulus: ada kesalahan fatal.'),
      );
      return null;
    });
  }, []);

  const nilai = useMemo<NilaiUi>(() => ({
    sirkuitTersorot, setSirkuitTersorot,
    itemInspeksi, setItemInspeksi,
    itemHover, setItemHover,
    ruanganTerdeteksi, setRuanganTerdeteksi,
    kontrolVirtual, setKontrol,
    sudutDollhouse, pakaiSudut,
    modeTeknis, setModeTeknis,
    layarPenuh, setLayarPenuh, toggleLayarPenuh,
    toast, beriToast,
    sesiLatihan, mulaiLatihan, aksiLatihan, selesaiLatihan,
    peringatanFatal, tutupPeringatanFatal: () => setPeringatanFatal(null),
  }), [
    sirkuitTersorot, itemInspeksi, itemHover, ruanganTerdeteksi,
    kontrolVirtual, setKontrol, sudutDollhouse, pakaiSudut,
    modeTeknis, layarPenuh, toggleLayarPenuh, toast, beriToast,
    sesiLatihan, mulaiLatihan, aksiLatihan, selesaiLatihan, peringatanFatal,
  ]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useUi(): NilaiUi {
  const v = useContext(Konteks);
  if (!v) throw new Error('useUi dipanggil di luar PenyediaUi');
  return v;
}
