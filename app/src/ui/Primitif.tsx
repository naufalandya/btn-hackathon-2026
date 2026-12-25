/**
 * Primitif UI TAPAK.
 *
 * Aturan yang dijaga komponen-komponen ini:
 * 1. SATU bentuk kartu, SATU bentuk modal, SATU bentuk stat. Dulu tiap fitur
 *    membawa gaya kartunya sendiri dan hasilnya saling menimpa di layar.
 * 2. Kode fitur (F0xx) BUKAN label pengguna. Ia dilewatkan sebagai prop
 *    `kode` dan hanya terlihat saat Mode Teknis menyala.
 * 3. Setiap daftar punya keadaan kosong yang menjelaskan, bukan ruang hampa.
 */
import { useEffect, type ReactNode } from 'react';
import { Ikon, type NamaIkon } from './Ikon.tsx';

export type Nada = 'netral' | 'aman' | 'waspada' | 'bahaya' | 'info' | 'navy' | 'emas';

const kelasNada = (n: Nada) => (n === 'netral' ? '' : ` ${n}`);

/* --------------------------------------------------------------------------
   Kartu & seksi
   ----------------------------------------------------------------------- */

export function Kartu({
  judul, ikon, ket, kode, aksi, anak, pad = true, nada = 'netral',
}: {
  judul?: string;
  ikon?: NamaIkon;
  ket?: ReactNode;
  kode?: string;
  aksi?: ReactNode;
  anak: ReactNode;
  pad?: boolean;
  nada?: Nada;
}) {
  const aksenKiri = nada !== 'netral'
    ? { borderLeft: `3px solid var(--${nada === 'navy' ? 'navy' : nada})` }
    : undefined;
  return (
    <section className="kartu" style={aksenKiri}>
      {judul && (
        <div className="kartu-judul">
          <div style={{ minWidth: 0 }}>
            <h3>
              {ikon && <Ikon nama={ikon} ukuran={15} />}
              {judul}
              {kode && <span className="kode-fitur">{kode}</span>}
            </h3>
            {ket && <div className="ket" style={{ marginTop: 2 }}>{ket}</div>}
          </div>
          {aksi && <div className="tombol-baris">{aksi}</div>}
        </div>
      )}
      <div style={pad ? { padding: 'var(--s4)' } : undefined}>{anak}</div>
    </section>
  );
}

/** Blok di dalam panel samping: label kecil + isi. Pengganti `.blok` lama. */
export function Seksi({
  label, kode, aksi, anak, hint,
}: { label: string; kode?: string; aksi?: ReactNode; anak: ReactNode; hint?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s2)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--s2)' }}>
        <span className="label-seksi">
          {label}
          {kode && <span className="kode-fitur">{kode}</span>}
        </span>
        {aksi && <div style={{ marginLeft: 'auto' }}>{aksi}</div>}
      </div>
      {hint && <p className="catatan" style={{ margin: 0 }}>{hint}</p>}
      {anak}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Angka & status
   ----------------------------------------------------------------------- */

export function Stat({
  label, nilai, satuan, sub, nada = 'netral',
}: { label: string; nilai: ReactNode; satuan?: string; sub?: string; nada?: Nada }) {
  return (
    <div className={`stat${kelasNada(nada)}`}>
      <span className="k">{label}</span>
      <span className="v">{nilai}{satuan && <small>{satuan}</small>}</span>
      {sub && <span className="s">{sub}</span>}
    </div>
  );
}

export function Pil({
  nada = 'netral', titik, ikon, children,
}: { nada?: Nada; titik?: boolean; ikon?: NamaIkon; children: ReactNode }) {
  return (
    <span className={`pil${kelasNada(nada)}`}>
      {titik && <span className="titik" />}
      {ikon && <Ikon nama={ikon} ukuran={12} />}
      {children}
    </span>
  );
}

export function BarisData({ k, v, kode }: { k: ReactNode; v: ReactNode; kode?: string }) {
  return (
    <div className="baris-data">
      <span>{k}{kode && <span className="kode-fitur" style={{ marginLeft: 6 }}>{kode}</span>}</span>
      <b>{v}</b>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Kontrol
   ----------------------------------------------------------------------- */

export function Segmen<T extends string>({
  nilai, opsi, ubah, penuh,
}: {
  nilai: T;
  opsi: readonly { nilai: T; label: string; ikon?: NamaIkon; judul?: string }[];
  ubah: (v: T) => void;
  penuh?: boolean;
}) {
  return (
    <div className={`segmen${penuh ? ' penuh' : ''}`} role="group">
      {opsi.map((o) => (
        <button
          key={o.nilai}
          aria-pressed={nilai === o.nilai}
          className={nilai === o.nilai ? 'aktif' : ''}
          onClick={() => ubah(o.nilai)}
          title={o.judul ?? o.label}
        >
          {o.ikon && <Ikon nama={o.ikon} ukuran={14} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Pesan
   ----------------------------------------------------------------------- */

const IKON_NADA: Record<Nada, NamaIkon> = {
  netral: 'info', info: 'info', aman: 'cekLingkaran',
  waspada: 'peringatan', bahaya: 'peringatan', navy: 'info', emas: 'bintang',
};

export function Banner({
  nada = 'info', judul, anak, aksi, ikon,
}: { nada?: Nada; judul?: string; anak?: ReactNode; aksi?: ReactNode; ikon?: NamaIkon }) {
  return (
    <div className={`banner${kelasNada(nada)}`} role={nada === 'bahaya' ? 'alert' : undefined}>
      <Ikon nama={ikon ?? IKON_NADA[nada]} ukuran={16} />
      <div style={{ minWidth: 0 }}>
        {judul && <b>{judul}</b>}
        {anak}
      </div>
      {aksi && <div className="banner-aksi">{aksi}</div>}
    </div>
  );
}

export function Kosong({ ikon = 'info', judul, anak }: { ikon?: NamaIkon; judul: string; anak?: ReactNode }) {
  return (
    <div className="kosong">
      <Ikon nama={ikon} ukuran={26} />
      <b>{judul}</b>
      {anak && <span>{anak}</span>}
    </div>
  );
}

export function Toast({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <div className="toast-dok" role="status">
      <Ikon nama="cekLingkaran" ukuran={15} />
      {pesan}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Modal — satu lapis, Esc menutup, scrim selalu ada.
   ----------------------------------------------------------------------- */

export function Modal({
  judul, ket, kode, ikon, tutup, anak, kaki, lebar,
}: {
  judul: string; ket?: string; kode?: string; ikon?: NamaIkon;
  tutup: () => void; anak: ReactNode; kaki?: ReactNode; lebar?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') tutup(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutup]);

  return (
    <div className="modal-backdrop" onClick={tutup} role="presentation">
      <div
        className={`modal-kotak${lebar ? ' lebar' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div style={{ minWidth: 0 }}>
            <h3>
              {ikon && <Ikon nama={ikon} ukuran={17} />}
              {judul}
              {kode && <span className="kode-fitur">{kode}</span>}
            </h3>
            {ket && <p>{ket}</p>}
          </div>
          <button className="modal-tutup" onClick={tutup} aria-label="Tutup">
            <Ikon nama="silang" ukuran={17} />
          </button>
        </header>
        <div className="modal-isi gulir">{anak}</div>
        {kaki && <footer className="modal-footer">{kaki}</footer>}
      </div>
    </div>
  );
}
