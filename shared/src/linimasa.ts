/**
 * F045 - Jejak Aktivitas & Linimasa (Activity Timeline & Incident Replay).
 *
 * Mengelompokkan riwayat peristiwa unit menjadi linimasa naratif yang mudah
 * dipahami manusia, mengelompokkan rangkaian event menjadi satu insiden utuh,
 * menegakkan privasi multi-peran, dan mendukung putar ulang di 3D twin.
 *
 * Sesuai aturan F045:
 * 1. Menampilkan narasi manusiawi, bukan baris log mentah JSON.
 * 2. Event terkait (misal: gas bocor + buzzer + pemutusan listrik + eskalasi)
 *    dikelompokkan menjadi SATU baris insiden yang dapat dibuka rinciannya.
 * 3. Menampilkan sumber data (fisik vs simulasi) secara jujur (F007).
 * 4. Mendukung putar ulang (incident replay) untuk validasi dan fallback demo.
 * 5. Linimasa milik penghuni. Pengelola/developer hanya melihat keselamatan,
 *    bukan aktivitas harian privasi penghuni.
 */
import type { Peran } from './pagar.ts';
import type { SumberPerangkat } from './protokol.ts';

export type KategoriEvent = 'keselamatan' | 'kelistrikan' | 'keamanan' | 'termal' | 'perawatan';
export type TingkatInsiden = 'info' | 'waspada' | 'kritis';

export interface EventLinimasa {
  id: string;
  ts: number;
  kategori: KategoriEvent;
  tingkat: TingkatInsiden;
  sumber: SumberPerangkat;
  narasi: string;
  insidenId?: string;
  ruanganId?: string;
  slotId?: string;
  dataSnapshot?: Record<string, unknown>;
}

export interface InsidenTerkelompok {
  id: string;
  judul: string;
  kategori: KategoriEvent;
  tingkat: TingkatInsiden;
  sumber: SumberPerangkat;
  mulaiTs: number;
  selesaiTs: number;
  ringkasan: string;
  events: EventLinimasa[];
  bisaDiputarUlang: boolean;
  statusSelesai: boolean;
}

/**
 * Format timestamp milidetik ke string jam lokal "HH:mm:ss" atau "DD/MM HH:mm".
 */
export function formatWaktuLinimasa(ts: number, denganTanggal = false): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  const jam = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  if (!denganTanggal) return jam;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${jam}`;
}

/**
 * F045 Aturan 2: Mengelompokkan deretan event individual menjadi insiden utuh.
 * Event dengan `insidenId` yang sama digabung menjadi satu baris insiden.
 * Event tanpa insidenId tetap diperlakukan sebagai catatan linimasa mandiri.
 */
export function kelompokkanEventKeInsiden(
  events: readonly EventLinimasa[],
): InsidenTerkelompok[] {
  const grupMap = new Map<string, EventLinimasa[]>();
  const mandiriList: EventLinimasa[] = [];

  // Urutkan event berdasarkan timestamp kronologis
  const sorted = [...events].sort((a, b) => a.ts - b.ts);

  for (const ev of sorted) {
    if (ev.insidenId) {
      const list = grupMap.get(ev.insidenId) ?? [];
      list.push(ev);
      grupMap.set(ev.insidenId, list);
    } else {
      mandiriList.push(ev);
    }
  }

  const hasil: InsidenTerkelompok[] = [];

  // 1. Proses insiden berkelompok
  for (const [insidenId, subEvents] of grupMap.entries()) {
    const tingkatTertinggi: TingkatInsiden = subEvents.some((e) => e.tingkat === 'kritis')
      ? 'kritis'
      : subEvents.some((e) => e.tingkat === 'waspada')
      ? 'waspada'
      : 'info';

    const adaSimulasi = subEvents.some((e) => e.sumber === 'simulasi');
    const sumber: SumberPerangkat = adaSimulasi ? 'simulasi' : 'fisik';
    const kategori = subEvents[0]!.kategori;
    const mulaiTs = subEvents[0]!.ts;
    const selesaiTs = subEvents[subEvents.length - 1]!.ts;

    // Judul insiden representatif
    const evKritis = subEvents.find((e) => e.tingkat === 'kritis') ?? subEvents[0]!;
    const judul = evKritis.narasi;
    const ringkasan = `${subEvents.length} rentetan peristiwa (${formatWaktuLinimasa(mulaiTs)} – ${formatWaktuLinimasa(selesaiTs)})`;

    hasil.push({
      id: insidenId,
      judul,
      kategori,
      tingkat: tingkatTertinggi,
      sumber,
      mulaiTs,
      selesaiTs,
      ringkasan,
      events: subEvents,
      bisaDiputarUlang: subEvents.some((e) => e.dataSnapshot !== undefined),
      statusSelesai: subEvents.some((e) => e.narasi.toLowerCase().includes('selesai') || e.narasi.toLowerCase().includes('normal')),
    });
  }

  // 2. Proses event mandiri
  for (const ev of mandiriList) {
    hasil.push({
      id: ev.id,
      judul: ev.narasi,
      kategori: ev.kategori,
      tingkat: ev.tingkat,
      sumber: ev.sumber,
      mulaiTs: ev.ts,
      selesaiTs: ev.ts,
      ringkasan: `Peristiwa tunggal pukul ${formatWaktuLinimasa(ev.ts)}`,
      events: [ev],
      bisaDiputarUlang: ev.dataSnapshot !== undefined,
      statusSelesai: true,
    });
  }

  // Urutkan insiden dari yang paling mutakhir (terbaru di atas)
  return hasil.sort((a, b) => b.mulaiTs - a.mulaiTs);
}

/**
 * F045 Aturan 5: Filter privasi linimasa berdasarkan peran pengguna.
 * Penghuni: melihat seluruh aktivitas rumah tangga.
 * Pengelola, Developer, Bank, Tukang: HANYA melihat insiden kategori keselamatan
 * dan temuan kelistrikan kritis, tidak boleh melihat aktivitas harian privasi.
 */
export function filterLinimasaPeran(
  daftarInsiden: readonly InsidenTerkelompok[],
  peran: Peran,
): InsidenTerkelompok[] {
  if (peran === 'penghuni' || peran === 'admin') {
    return [...daftarInsiden];
  }

  // Peran pihak ketiga hanya boleh melihat keselamatan
  return daftarInsiden.filter((ins) => {
    if (ins.kategori === 'keselamatan') return true;
    if (ins.kategori === 'kelistrikan' && ins.tingkat === 'kritis') return true;
    return false;
  });
}
