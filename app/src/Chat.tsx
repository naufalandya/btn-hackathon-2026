/**
 * F101 - Antarmuka Chat & Konteks Twin.
 *
 * Aturan 1: chat MENYATU dengan twin, bukan jendela terpisah. Jawaban yang
 * menyebut dapur bisa diklik untuk membawa kamera ke dapur -- itu sebabnya
 * `ruanganTerkait` ikut dikembalikan asisten, bukan hanya teks.
 *
 * Aturan 4: saran pertanyaan selalu ada. Orang yang baru melihat kotak chat
 * tidak tahu boleh bertanya apa, dan di booth tidak ada waktu untuk bingung.
 *
 * Aturan 3 ditegakkan di sisi asisten, bukan di sini: setiap angka sudah
 * membawa sumbernya di dalam teks. Panel ini hanya menambahkan jejak ALAT yang
 * dipanggil, supaya siapa pun bisa memeriksa bahwa angkanya tidak dikarang.
 */
import { useRef, useState } from 'react';
import { SARAN_PERTANYAAN } from '@sigap/shared';
import type { Jawaban } from '@sigap/server';
import { useTwin } from './store.ts';
import { Ikon } from './ui/Ikon.tsx';
import { Pil } from './ui/Primitif.tsx';

interface Baris {
  dari: 'orang' | 'sigap';
  teks: string;
  jawaban?: Jawaban;
}

export function PanelChat() {
  const tanya = useTwin((s) => s.tanyaAsisten);
  const teleport = useTwin((s) => s.teleport);
  const namaRuangan = useTwin((s) => s.unit.ruangan);
  const [riwayat, setRiwayat] = useState<Baris[]>([]);
  const [teks, setTeks] = useState('');
  const akhir = useRef<HTMLDivElement>(null);

  const kirim = (ucapan: string) => {
    const bersih = ucapan.trim();
    if (!bersih) return;
    const j = tanya(bersih);
    setRiwayat((r) => [...r, { dari: 'orang', teks: bersih }, { dari: 'sigap', teks: j.teks, jawaban: j }]);
    setTeks('');
    // Gulirkan setelah render, bukan sebelum.
    requestAnimationFrame(() => akhir.current?.scrollIntoView({ block: 'end' }));
  };

  const nama = (id: string) => namaRuangan.find((r) => r.id === id)?.nama ?? id;

  return (
    <div className="blok chat">
      <span>
        Tanya TAPAK
        <Pil nada="info" titik>simulasi</Pil>
      </span>

      <div className="chat-riwayat">
        {riwayat.length === 0 && (
          <p className="catatan">
            Delapan perintah di bawah dijawab <b>tanpa internet</b>. Kamus intent
            ada di perangkat, bukan di server.
          </p>
        )}
        {riwayat.map((b, i) => (
          <div key={i} className={`chat-baris ${b.dari}`}>
            <p>{b.teks}</p>

            {/* Aturan 1: ruangan yang disebut bisa diklik ke kamera. */}
            {b.jawaban && b.jawaban.ruanganTerkait.length > 0 && (
              <div className="chat-tautan">
                {[...new Set(b.jawaban.ruanganTerkait)].map((id) => (
                  <button key={id} onClick={() => teleport(id)}>Lihat {nama(id)}</button>
                ))}
              </div>
            )}

            {/* Jejak audit: alat apa yang dipanggil untuk menghasilkan angkanya. */}
            {b.jawaban && b.jawaban.alatDipakai.length > 0 && (
              <small className="chat-alat">alat: {b.jawaban.alatDipakai.join(', ')}</small>
            )}
            {b.jawaban?.perluLlm && (
              <small className="chat-alat">di luar kamus lokal — butuh model daring</small>
            )}
          </div>
        ))}
        <div ref={akhir} />
      </div>

      {/* Aturan 4: saran selalu ada, bukan hanya saat riwayat kosong -- di booth
          orang bergantian memakai layar yang sama tanpa me-reset apa pun. */}
      <div className="tombol-baris bungkus">
        {SARAN_PERTANYAAN.map((s) => (
          <button key={s} className="saran" onClick={() => kirim(s)}>{s}</button>
        ))}
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => { e.preventDefault(); kirim(teks); }}
      >
        <input
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder="rumah aman nggak?"
          aria-label="Pertanyaan untuk TAPAK"
        />
        <button type="submit" className="btn-utama" aria-label="Kirim pertanyaan">
          <Ikon nama="panahKanan" ukuran={15} />
        </button>
      </form>
    </div>
  );
}
