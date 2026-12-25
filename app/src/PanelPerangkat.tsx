/**
 * F015 - Panel detail perangkat, dan F043 - Kontrol Garasi.
 *
 * F015 aturan 2: panel muncul di sisi layar, tidak menutupi titik yang diklik.
 * F006 aturan 1: UI SELALU menampilkan `reported`. `desired` ditampilkan sebagai
 *   niat yang tertunda, dengan indikator berbeda.
 * F007 aturan 4: setiap angka menyebut sumber datanya.
 */
import { useMemo } from 'react';
import type { RingkasanPerangkat } from '@sigap/server';
import { evaluasiKesehatanSensor, type SlotPerangkat } from '@sigap/shared';
import { GAYA_STATUS, kunciGaya } from './Perangkat.tsx';
import type { BacaanMetrik } from './store.ts';

const SATUAN: Record<string, string> = {
  gas_lpg_ppm: 'ppm', suhu_c: '°C', kelembapan_rh: '%', asap_ppm: 'ppm',
  co_ppm: 'ppm', pm25_ugm3: 'µg/m³', arus_a: 'A', tegangan_v: 'V',
  daya_w: 'W', faktor_daya: '', energi_kwh: 'kWh', aliran_lpm: 'L/mnt',
  gerak: '', kontak: '',
};

export function PanelPerangkat({
  slot, ringkasan, bacaan, catatanPerintah, kirimAksi,
}: {
  slot: SlotPerangkat;
  ringkasan: RingkasanPerangkat | undefined;
  bacaan: BacaanMetrik[];
  catatanPerintah: string | null;
  kirimAksi: (deviceId: string, aksi: 'set_servo' | 'set_relay' | 'buzzer', nilai: number | string) => void;
}) {
  const gaya = GAYA_STATUS[kunciGaya(ringkasan)]!;

  if (!ringkasan) {
    return (
      <div className="blok temuan">
        <span>Slot {slot.slotId}</span>
        <p style={{ color: gaya.warna }}>{gaya.ikon} {gaya.teks}</p>
        <p>Kapabilitas slot: {slot.kapabilitas.join(', ')}</p>
      </div>
    );
  }

  const punya = (k: string) => slot.kapabilitas.includes(k as never);
  const nilaiServo = ringkasan.reported['set_servo'];
  const nilaiRelay = ringkasan.reported['set_relay'];
  const driftServo = ringkasan.drift.includes('set_servo');

  const hasilUji = useMemo(() => {
    if (bacaan.length === 0) return null;
    const bUtama = bacaan[0]!;
    return evaluasiKesehatanSensor(
      {
        deviceId: ringkasan.deviceId,
        slotId: slot.slotId,
        metrik: bUtama.metrik,
        tsPertamaKaliAktif: Date.now() - 48 * 3600 * 1000,
      },
      bUtama.nilai,
      [],
      Date.now(),
    );
  }, [ringkasan, slot, bacaan]);

  return (
    <div className="blok temuan">
      <span>Slot {slot.slotId}</span>
      <p style={{ color: gaya.warna }}>
        <b>{gaya.ikon} {gaya.teks}</b><br />
        <span className="mono">{ringkasan.deviceId}</span>
      </p>

      {bacaan.length > 0 && (
        <table className="metrik">
          <tbody>
            {bacaan.map((b) => (
              <tr key={b.metrik}>
                <td>{b.metrik}</td>
                <td className="angka">
                  {b.nilai.toFixed(b.metrik === 'energi_kwh' ? 4 : 1)} {SATUAN[b.metrik] ?? ''}
                </td>
                <td className={b.mutu === 'ok' ? 'redup' : 'hati'}>
                  {/* F007 aturan 4: sumber data disebut di setiap angka. */}
                  {ringkasan.sumber}{b.mutu !== 'ok' ? ` · ${b.mutu}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* F037: Status Uji Mandiri & Kesehatan Sensor */}
      {hasilUji && (
        <div style={{
          marginTop: '8px',
          padding: '6px 8px',
          background: 'var(--kartu-2)',
          borderRadius: '4px',
          fontSize: '11px',
          border: `1px solid ${hasilUji.status === 'sehat' ? 'var(--aman)' : 'var(--waspada)'}`,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600 }}>🩺 Uji Mandiri Sensor (F037)</span>
            <span style={{
              color: hasilUji.status === 'sehat' ? 'var(--aman)' : 'var(--waspada)',
              fontWeight: 'bold',
              fontSize: '10px',
            }}>
              {hasilUji.status === 'sehat' ? '● Sehat' : `● ${hasilUji.status.toUpperCase()}`}
            </span>
          </div>
          <div style={{ fontSize: '10px', color: 'var(--tinta-3)', marginTop: '3px' }}>
            {hasilUji.pesan}
          </div>
          {hasilUji.saranPerawatan && (
            <div style={{ fontSize: '10px', color: 'var(--info)', marginTop: '2px' }}>
              💡 {hasilUji.saranPerawatan}
            </div>
          )}
        </div>
      )}

      {/* F043: kontrol garasi. Momen demo inti. */}
      {punya('aktuator_servo') && (
        <div className="aksi">
          <span>Pintu garasi</span>
          <div className="tombol-baris">
            <button onClick={() => kirimAksi(ringkasan.deviceId, 'set_servo', 90)}>Buka</button>
            <button onClick={() => kirimAksi(ringkasan.deviceId, 'set_servo', 0)}>Tutup</button>
          </div>
          <p className={driftServo ? 'hati' : 'redup'}>
            Dilaporkan perangkat: <b>{nilaiServo === undefined ? 'belum ada' : `${nilaiServo}°`}</b>
            {driftServo && (
              <>
                <br />Diinginkan: {String(ringkasan.desired['set_servo'])}° —
                {' '}<b>belum terkonfirmasi perangkat</b>
              </>
            )}
          </p>
        </div>
      )}

      {punya('aktuator_relay') && (
        <div className="aksi">
          <span>Sirkuit dapur</span>
          <div className="tombol-baris">
            <button onClick={() => kirimAksi(ringkasan.deviceId, 'set_relay', 'on')}>Nyalakan</button>
            <button onClick={() => kirimAksi(ringkasan.deviceId, 'set_relay', 'off')}>Putus</button>
          </div>
          <p className="redup">
            Dilaporkan perangkat: <b>{nilaiRelay === undefined ? 'belum ada' : String(nilaiRelay)}</b>
          </p>
        </div>
      )}

      {punya('buzzer') && (
        <div className="aksi">
          <span>Buzzer</span>
          <div className="tombol-baris">
            <button onClick={() => kirimAksi(ringkasan.deviceId, 'buzzer', 'on')}>Uji bunyi</button>
            <button onClick={() => kirimAksi(ringkasan.deviceId, 'buzzer', 'off')}>Diam</button>
          </div>
        </div>
      )}

      {catatanPerintah && (
        <p className={catatanPerintah.startsWith('Terkonfirmasi') ? 'baik' : 'hati'}>
          {catatanPerintah}
        </p>
      )}
    </div>
  );
}
