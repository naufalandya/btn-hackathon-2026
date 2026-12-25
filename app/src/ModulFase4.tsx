import { useState, useMemo } from 'react';
import type { UnitRumah, EventLinimasa } from '@sigap/shared';
import {
  terbitkanPasporRumah, cetakSertifikatPasporTeks,
  hitungRisikoAgunanFisik, buatBerkasKlaimAsuransi,
  evaluasiKualitasAirUnit,
  mulaiSesiLatihan, catatAksiLatihan, selesaikanSesiLatihan,
  type SesiLatihan,
  type ItemRencanaRenovasi, simulasikanRencanaRenovasi,
  hitungPotensiSolarUnit,
  evaluasiRisikoGenangan,
} from '@sigap/shared';

// ============================================================================
// 1. MODAL PASPOR RUMAH (F087)
// ============================================================================
export function ModalPasporRumah({
  unit,
  onTutup,
}: {
  unit: UnitRumah;
  onTutup: () => void;
}) {
  const paspor = useMemo(() => {
    return terbitkanPasporRumah(
      unit.unitId,
      unit.templateId,
      'DEBITUR-LAMA-772',
      'DEBITUR-BARU-883',
      {
        luasBangunanM2: unit.luasBangunanM2,
        luasTanahM2: unit.luasTanahM2,
        jumlahSirkuit: unit.sirkuitListrik.length,
        dayaVa: unit.panel?.dayaTerpasangVA ?? 1300,
        jenisSeptic: unit.septicTank?.jenis ?? 'standar-sni',
        jenisSumberAir: unit.sumberAir?.jenis ?? 'sumur_bor',
        indeksHistoris: [
          { tahun: 2024, skor: 82, predikat: 'Layak Huni Baik' },
          { tahun: 2025, skor: 86, predikat: 'Terawat Sangat Baik' },
          { tahun: 2026, skor: 89, predikat: 'Terawat Sangat Baik (Retrofit Termal)' },
        ],
        perawatan: [
          { tanggal: '2025-03-12', kategori: 'Listrik', deskripsi: 'Pemasangan arrester petir & pengetatan terminal MCB' },
          { tanggal: '2025-08-20', kategori: 'Sanitasi', deskripsi: 'Pengurasan berkala septic tank biofilter' },
          { tanggal: '2026-01-15', kategori: 'Atap', deskripsi: 'Aplikasi cat reflektif insulasi termal plafon' },
        ],
      },
    );
  }, [unit]);

  const teksSertifikat = useMemo(() => cetakSertifikatPasporTeks(paspor), [paspor]);

  return (
    <div className="modal-backdrop" onClick={onTutup}>
      <div className="modal-kotak" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px', width: '92%' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>📜</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '14px' }}>Paspor Rumah Digital As-Built (F087)</h3>
              <p style={{ margin: 0, fontSize: '11px', color: 'var(--tinta-3)' }}>Transfer Kepemilikan & Sertifikasi Teknis Agunan KPR BTN</p>
            </div>
          </div>
          <button onClick={onTutup} style={{ background: 'transparent', border: 'none', color: 'var(--tinta-3)', cursor: 'pointer', fontSize: '16px' }}>✕</button>
        </div>

        <div style={{ padding: '14px 16px', overflowY: 'auto', maxHeight: '60vh', fontSize: '12px' }}>
          <div style={{ background: 'var(--kartu-3)', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--info)', marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--info)', fontWeight: 'bold' }}>
              <span>{paspor.nomorPaspor}</span>
              <span>VERIFIED BTN AS-BUILT</span>
            </div>
            <div style={{ fontSize: '10px', color: 'var(--tinta-3)', marginTop: '3px' }}>
              Integritas SHA-256: <code style={{ color: 'var(--aman)' }}>{paspor.hashIntegritas}</code>
            </div>
          </div>

          <pre className="lembar-tukang-pre" style={{ margin: 0, maxHeight: '280px', overflowY: 'auto' }}>
            {teksSertifikat}
          </pre>

          <div style={{ marginTop: '10px', padding: '8px 10px', background: 'var(--navy-soft)', borderRadius: '6px', border: '1px solid var(--navy-garis)', fontSize: '11px', color: 'var(--tinta-2)' }}>
            🔒 <b>Jaminan Privasi F087:</b> Data harian, kebiasaan penghuni lama, dan linimasa aktivitas dimusnahkan saat alih kepemilikan. Hanya spesifikasi teknis fisik as-built yang ditransfer ke pemilik baru.
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={() => window.print()} style={{ background: 'var(--navy)', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 600 }}>
            🖨️ Cetak Paspor Digital
          </button>
          <button onClick={onTutup} style={{ background: 'var(--kertas-2)', color: 'var(--tinta)', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. MODAL PROTEKSI AGUNAN & KLAIM ASURANSI (F096)
// ============================================================================
export function ModalProteksiAgunan({
  unit,
  linimasa,
  onTutup,
}: {
  unit: UnitRumah;
  linimasa: EventLinimasa[];
  onTutup: () => void;
}) {
  const [berkasKlaim, setBerkasKlaim] = useState<string | null>(null);

  const evaluasi = useMemo(() => {
    return hitungRisikoAgunanFisik({
      unitId: unit.unitId,
      cluster: 'Griya Harapan BTN',
      skorRisikoListrikKebakaran: 15,
      skorRisikoSanitasiSeptic: 20,
      skorRisikoGenanganBanjir: 10,
      skorKelayakhunianUnit: 88,
      mitigasiAktif: {
        pemutusGasOtomatis: true,
        sensorAsapAktif: true,
        puilE01BebasPelanggaran: true,
        smartLockTerpasang: false,
      },
    });
  }, [unit]);

  const buatKlaim = (jenis: 'kebakaran' | 'kebocoran_pipa_parah' | 'genangan_banjir') => {
    const bukti = linimasa.slice(0, 5).map((e) => ({
      ts: e.ts,
      event: e.narasi,
      buktiFisik: `Sensor ${e.kategori} membaca anomali pada tingkat ${e.tingkat}`,
    }));
    const k = buatBerkasKlaimAsuransi(unit.unitId, jenis, bukti);
    setBerkasKlaim(JSON.stringify(k, null, 2));
  };

  return (
    <div className="modal-backdrop" onClick={onTutup}>
      <div className="modal-kotak" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px', width: '92%' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>🏦</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '14px' }}>Proteksi Agunan & Asuransi Properti (F096)</h3>
              <p style={{ margin: 0, fontSize: '11px', color: 'var(--tinta-3)' }}>Kepatuhan POJK 29/2024 & Pengurangan Risiko Fisik Properti Bank BTN</p>
            </div>
          </div>
          <button onClick={onTutup} style={{ background: 'transparent', border: 'none', color: 'var(--tinta-3)', cursor: 'pointer', fontSize: '16px' }}>✕</button>
        </div>

        <div style={{ padding: '14px 16px', overflowY: 'auto', maxHeight: '60vh', fontSize: '12px' }}>
          {/* POJK Compliance Alert */}
          <div style={{ padding: '8px 10px', background: 'var(--waspada-soft)', border: '1px solid var(--waspada)', borderRadius: '6px', color: 'var(--waspada-soft)', fontSize: '11px', marginBottom: '12px' }}>
            ⚖️ <b>Batas Kepatuhan POJK 29/2024:</b> {evaluasi.disclaimerHukumPojk}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
            <div style={{ background: 'var(--kartu-3)', padding: '10px', borderRadius: '6px', border: '1px solid var(--garis-tipis)' }}>
              <div style={{ color: 'var(--tinta-3)', fontSize: '11px' }}>Skor Risiko Fisik Agunan</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: evaluasi.kategoriRisiko === 'rendah' ? 'var(--aman)' : 'var(--bahaya)' }}>
                {evaluasi.skorRisikoAgunanFisik} <span style={{ fontSize: '12px', color: 'var(--tinta-3)' }}>/ 100</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--tinta-2)', marginTop: '2px' }}>
                Kategori: <b style={{ textTransform: 'uppercase', color: 'var(--aman)' }}>{evaluasi.kategoriRisiko}</b>
              </div>
            </div>

            <div style={{ background: 'var(--kartu-3)', padding: '10px', borderRadius: '6px', border: '1px solid var(--garis-tipis)' }}>
              <div style={{ color: 'var(--tinta-3)', fontSize: '11px' }}>Insentif Premi Asuransi Kebakaran</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--info)' }}>
                -{evaluasi.estimasiDiskonPremiPersen}%
              </div>
              <div style={{ fontSize: '11px', color: 'var(--tinta-2)', marginTop: '2px' }}>
                Status: <b>{evaluasi.kelayakanDiskonPremiAsuransi ? 'Memenuhi Syarat Diskon' : 'Belum Memenuhi'}</b>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <span style={{ fontWeight: 600, color: 'var(--tinta)', display: 'block', marginBottom: '4px' }}>Faktor Peringan Risiko Fisik Terverifikasi:</span>
            <ul style={{ margin: 0, paddingLeft: '18px', color: 'var(--tinta-3)', fontSize: '11px' }}>
              {evaluasi.faktorPeringan.map((f, i) => (
                <li key={i} style={{ color: 'var(--aman)' }}>{f}</li>
              ))}
            </ul>
          </div>

          {berkasKlaim ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--info)' }}>Berkas Linimasa Bukti Klaim Asuransi (F045 + F096)</span>
                <button onClick={() => setBerkasKlaim(null)} style={{ background: 'transparent', border: 'none', color: 'var(--tinta-3)', cursor: 'pointer', fontSize: '11px' }}>Reset</button>
              </div>
              <pre className="lembar-tukang-pre" style={{ maxHeight: '140px', overflowY: 'auto', fontSize: '10px' }}>
                {berkasKlaim}
              </pre>
            </div>
          ) : (
            <div style={{ marginTop: '10px' }}>
              <span style={{ fontWeight: 600, color: 'var(--tinta)', display: 'block', marginBottom: '6px' }}>Ekspor Berkas Bukti Klaim Asuransi Properti:</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => buatKlaim('kebakaran')}
                  style={{ flex: 1, padding: '6px', background: 'var(--bahaya)', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
                >
                  🔥 Klaim Kebakaran
                </button>
                <button
                  onClick={() => buatKlaim('kebocoran_pipa_parah')}
                  style={{ flex: 1, padding: '6px', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
                >
                  💧 Pipa Pecah
                </button>
                <button
                  onClick={() => buatKlaim('genangan_banjir')}
                  style={{ flex: 1, padding: '6px', background: 'var(--tinta-2)', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
                >
                  🌊 Banjir
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={onTutup} style={{ background: 'var(--kertas-2)', color: 'var(--tinta)', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. MODAL PROVISIONING MASSAL LAPANGAN (F097)
// ============================================================================
export function ModalProvisioning({
  unit,
  onTutup,
}: {
  unit: UnitRumah;
  onTutup: () => void;
}) {
  const [slotDipilih, setSlotDipilih] = useState<string>(unit.slotPerangkat[0]?.slotId ?? 's-dapur');

  const config = useMemo(() => {
    return {
      unitId: unit.unitId,
      slotId: slotDipilih,
      macAddress: '24:DC:C3:9B:4A:12',
      topicMqttTelemetri: `btn/${unit.unitId}/${slotDipilih}/telemetri`,
      topicMqttPerintah: `btn/${unit.unitId}/${slotDipilih}/perintah`,
      intervalDetik: 2,
    };
  }, [unit.unitId, slotDipilih]);

  const hasilSelfTest = useMemo(() => {
    return {
      lulus: true,
      catatan: 'Sensor LPG normal, relay responsif, buzzer bersuara mandiri edge.',
    };
  }, []);

  return (
    <div className="modal-backdrop" onClick={onTutup}>
      <div className="modal-kotak" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '92%' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>📱</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '14px' }}>Provisioning Massal Teknisi (F097)</h3>
              <p style={{ margin: 0, fontSize: '11px', color: 'var(--tinta-3)' }}>Alur Cepat &lt; 4 Menit Tanpa Laptop via Pemindaian QR</p>
            </div>
          </div>
          <button onClick={onTutup} style={{ background: 'transparent', border: 'none', color: 'var(--tinta-3)', cursor: 'pointer', fontSize: '16px' }}>✕</button>
        </div>

        <div style={{ padding: '14px 16px', overflowY: 'auto', maxHeight: '60vh', fontSize: '12px' }}>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ color: 'var(--tinta-3)', fontSize: '11px' }}>Pilih Slot Pemasangan Unit:</span>
            <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
              {unit.slotPerangkat.map((s) => (
                <button
                  key={s.slotId}
                  onClick={() => setSlotDipilih(s.slotId)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    border: '1px solid',
                    borderColor: slotDipilih === s.slotId ? 'var(--info)' : 'var(--garis)',
                    background: slotDipilih === s.slotId ? 'var(--navy)' : 'var(--kartu-2)',
                    color: slotDipilih === s.slotId ? '#fff' : 'var(--tinta)',
                    cursor: 'pointer',
                  }}
                >
                  {s.slotId}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: '12px', background: 'var(--kartu-3)', padding: '12px', borderRadius: '8px', border: '1px solid var(--navy-garis)', marginBottom: '12px' }}>
            {/* Visual Mock QR */}
            <div style={{ width: '130px', height: '130px', background: '#fff', borderRadius: '6px', padding: '6px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: '100%', height: '100%', border: '4px solid #000', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '2px', padding: '4px' }}>
                {Array.from({ length: 25 }).map((_, i) => (
                  <div key={i} style={{ background: (i % 2 === 0 || i % 3 === 0) ? '#000' : '#fff', borderRadius: '1px' }} />
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 'bold', color: 'var(--info)', fontSize: '12px', marginBottom: '4px' }}>
                QR Pemasangan Lapangan
              </div>
              <div style={{ fontSize: '11px', color: 'var(--garis)' }}>Unit: <b>{config.unitId}</b></div>
              <div style={{ fontSize: '11px', color: 'var(--garis)' }}>Slot: <b>{config.slotId}</b></div>
              <div style={{ fontSize: '11px', color: 'var(--garis)' }}>MAC: <code>{config.macAddress}</code></div>
              <div style={{ fontSize: '10px', color: 'var(--tinta-3)', marginTop: '6px' }}>
                Topic Telemetri: <code>{config.topicMqttTelemetri}</code>
              </div>
              <div style={{ fontSize: '10px', color: 'var(--tinta-3)' }}>
                Interval Kirim: <b>{config.intervalDetik}s</b>
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--kartu-2)', padding: '10px', borderRadius: '6px', border: '1px solid var(--garis-tipis)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontWeight: 600, color: 'var(--tinta)' }}>Uji Mandiri Sensor & Aktuator (F037)</span>
              <span style={{ color: hasilSelfTest.lulus ? 'var(--aman)' : 'var(--bahaya)', fontWeight: 'bold' }}>
                {hasilSelfTest.lulus ? '✅ LULUS UJI' : '❌ GAGAL UJI'}
              </span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--tinta-3)' }}>
              {hasilSelfTest.catatan}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--tinta-3)', marginTop: '4px' }}>
              Status perangkat otomatis berubah menjadi <b>"terpasang"</b> setelah lulus uji mandiri.
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onTutup} style={{ background: 'var(--kertas-2)', color: 'var(--tinta)', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MODAL / BANNER LATIHAN DARURAT (F038)
// ============================================================================
export function BannerLatihanDarurat({
  sesi,
  onAksi,
  onSelesai,
}: {
  sesi: SesiLatihan;
  onAksi: (jenis: 'evakuasi_pintu_depan' | 'evakuasi_pintu_belakang' | 'buka_ventilasi' | 'nyalakan_sakelar') => void;
  onSelesai: () => void;
}) {
  return (
    <div
      style={{
        // Pita darurat duduk tepat di bawah bar konteks dan di kanan rel
        // navigasi -- tidak pernah menutupi kontrol navigasi utama.
        position: 'fixed',
        top: 'calc(var(--bar) + 12px)',
        left: 'calc(var(--rel) + 16px)',
        right: '16px',
        zIndex: 350,
        background: 'linear-gradient(90deg, var(--bahaya) 0%, var(--bahaya) 100%)',
        color: '#fff',
        padding: '10px 16px',
        borderRadius: '8px',
        boxShadow: 'var(--bayang-3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        border: '2px solid var(--bahaya-garis)',
      }}
    >
      <div>
        <div style={{ fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>🚨</span> {sesi.bannerLatihan}
        </div>
        <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.82)', marginTop: '2px' }}>
          Pola Buzzer: <b>{sesi.polaBuzzer}</b> &middot; Eskalasi Luar: <b>DINONAKTIFKAN (F038)</b>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <button
          onClick={() => onAksi('buka_ventilasi')}
          style={{ background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.6)', color: '#fff', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}
        >
          🪟 Buka Ventilasi
        </button>
        <button
          onClick={() => onAksi('evakuasi_pintu_depan')}
          style={{ background: 'var(--aman)', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
        >
          🚪 Evakuasi Pintu Depan
        </button>
        <button
          onClick={() => onAksi('nyalakan_sakelar')}
          style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.5)', color: '#fff', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}
          title="Uji Kesalahan Fatal Latihan"
        >
          ⚡ Nyalakan Sakelar Listrik (Uji)
        </button>
        <button
          onClick={onSelesai}
          style={{ background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.45)', color: '#fff', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
        >
          Selesai Latihan
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 5. WIDGET PANEL FASE 4 DI SIDEBAR (SOLAR, RENOVASI, AIR, DRAINASE, HUNIAN, ELDER)
// ============================================================================
export function PanelFiturFase4({
  unit,
  onBukaPaspor,
  onBukaAgunan,
  onBukaProvisioning,
  onMulaiLatihan,
}: {
  unit: UnitRumah;
  onBukaPaspor: () => void;
  onBukaAgunan: () => void;
  onBukaProvisioning: () => void;
  onMulaiLatihan: () => void;
}) {
  // F075: Solar
  const solar = useMemo(() => {
    return hitungPotensiSolarUnit(unit.unitId, unit.orientasiUtaraDerajat ?? 0, unit.luasBangunanM2);
  }, [unit]);

  // F086: Renovasi
  const [varianRenovasi, setVarianRenovasi] = useState<'perluas_dapur_ke_belakang' | 'tambah_kamar_tidur' | 'tutup_ventilasi_dapur'>('perluas_dapur_ke_belakang');
  const hasilRenovasi = useMemo(() => {
    const list: ItemRencanaRenovasi[] = [
      {
        id: 'renov-1',
        jenis: varianRenovasi,
        deskripsi: varianRenovasi === 'perluas_dapur_ke_belakang'
          ? 'Perluasan dapur permanen ke sisa halaman belakang'
          : varianRenovasi === 'tambah_kamar_tidur'
          ? 'Penambahan kamar tidur baru 3x3m'
          : 'Penutupan ventilasi dapur dengan jendela kaca mati',
        estimasiBiayaRp: varianRenovasi === 'perluas_dapur_ke_belakang' ? 18000000 : varianRenovasi === 'tambah_kamar_tidur' ? 24000000 : 3500000,
      },
    ];
    return simulasikanRencanaRenovasi(unit.unitId, 85, list);
  }, [unit.unitId, varianRenovasi]);

  // F066: Kualitas Air
  const kualitasAir = useMemo(() => {
    return evaluasiKualitasAirUnit({
      unitId: unit.unitId,
      jarakSepticKeSumurM: 6.2,
      septicUndersizedAtauPenuh: false,
      proksiTerkini: {
        ts: Date.now(),
        tdsPpm: 240,
        kekeruhanNtu: 2.1,
        ph: 7.2,
        suhuC: 27.5,
      },
      ujiLabTerakhir: null,
    });
  }, [unit.unitId]);

  // F067: Drainase & Genangan
  const [tinggiGenanganSimulasi, setTinggiGenanganSimulasi] = useState<number>(12);
  const drainase = useMemo(() => {
    return evaluasiRisikoGenangan({
      unitId: unit.unitId,
      elevasiLantaiRumahCm: 12,
      tinggiStopKontakTerendahCm: 35,
      laporanTerbaru: tinggiGenanganSimulasi > 0 ? {
        id: 'lap-01',
        unitId: unit.unitId,
        ts: Date.now(),
        tinggiGenanganCm: tinggiGenanganSimulasi,
        lokasi: tinggiGenanganSimulasi > 12 ? 'masuk_ke_dalam_rumah' : 'halaman_depan',
        durasiJam: 2,
        adaFoto: true,
        catatanPenghuni: 'Genangan hujan deras saluran depan meluap',
      } : null,
      frekuensiGenanganPerTahun: 2,
    });
  }, [unit.unitId, tinggiGenanganSimulasi]);

  // F046: Verifikasi Hunian
  const [optInHunian, setOptInHunian] = useState(true);

  // F047: Eldercare
  const [eldercareAktif, setEldercareAktif] = useState(false);

  return (
    <div className="modul-fase4-container" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* 1. Hub Tombol Dokumen & Aksi Fase 4 */}
      <div className="blok" style={{ borderLeft: '4px solid var(--info)' }}>
        <span>Layanan Agunan, Paspor & Latihan BTN</span>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '6px' }}>
          <button className="btn-mode" onClick={onBukaPaspor} style={{ fontSize: '11px', padding: '6px' }}>
            📜 Paspor Rumah (F087)
          </button>
          <button className="btn-mode" onClick={onBukaAgunan} style={{ fontSize: '11px', padding: '6px' }}>
            🏦 Skor Agunan (F096)
          </button>
          <button className="btn-mode" onClick={onBukaProvisioning} style={{ fontSize: '11px', padding: '6px' }}>
            📱 QR Pemasangan (F097)
          </button>
          <button className="btn-mode" onClick={onMulaiLatihan} style={{ fontSize: '11px', padding: '6px', background: 'var(--bahaya)', color: '#fff', borderColor: 'var(--bahaya)' }}>
            🚨 Latihan Darurat (F038)
          </button>
        </div>
      </div>

      {/* 2. Potensi PLTS Surya (F075) */}
      <div className="blok" style={{ borderLeft: '4px solid var(--waspada)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Potensi Solar PLTS Atap (F075)</span>
          <span style={{ fontSize: '10px', color: 'var(--waspada)', fontWeight: 'bold' }}>☀️ Tropis</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '6px', fontSize: '11px' }}>
          <div style={{ background: 'var(--kartu-2)', padding: '6px 8px', borderRadius: '4px' }}>
            <span style={{ color: 'var(--tinta-3)', fontSize: '10px' }}>Kapasitas PLTS</span>
            <div style={{ fontWeight: 'bold', color: 'var(--tinta)' }}>{solar.kapasitasTerpasangKwp} kWp</div>
          </div>
          <div style={{ background: 'var(--kartu-2)', padding: '6px 8px', borderRadius: '4px' }}>
            <span style={{ color: 'var(--tinta-3)', fontSize: '10px' }}>Est. Hemat / Bln</span>
            <div style={{ fontWeight: 'bold', color: 'var(--aman)' }}>Rp {solar.estimasiHematBulananRp.toLocaleString('id-ID')}</div>
          </div>
        </div>
        <div style={{ fontSize: '10px', color: 'var(--tinta-2)', marginTop: '6px' }}>
          🏠 <b>Naungan Termal:</b> {solar.efekNaunganTermal}
        </div>
      </div>

      {/* 3. Simulasi Renovasi Digital Twin (F086) */}
      <div className="blok" style={{ borderLeft: '4px solid var(--ungu)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Simulasi Rencana Renovasi (F086)</span>
          <span style={{ fontSize: '10px', color: 'var(--ungu)' }}>Digital Twin Pre-check</span>
        </div>
        <div style={{ marginTop: '6px' }}>
          <select
            value={varianRenovasi}
            onChange={(e) => setVarianRenovasi(e.target.value as any)}
            style={{ width: '100%', padding: '4px 6px', fontSize: '11px', background: 'var(--kartu-3)', color: 'var(--tinta)', border: '1px solid var(--tinta-2)', borderRadius: '4px' }}
          >
            <option value="perluas_dapur_ke_belakang">Perluas Dapur ke Belakang</option>
            <option value="tambah_kamar_tidur">Tambah Kamar Tidur Baru</option>
            <option value="tutup_ventilasi_dapur">Tutup Ventilasi Dapur</option>
          </select>
        </div>

        <div style={{ marginTop: '6px', padding: '6px 8px', background: 'var(--kartu-2)', borderRadius: '4px', fontSize: '11px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Indeks Kelayakhunian:</span>
            <span style={{ color: hasilRenovasi.deltaSkor < 0 ? 'var(--bahaya)' : 'var(--aman)', fontWeight: 'bold' }}>
              {hasilRenovasi.skorKelayakhunianAwal} → {hasilRenovasi.skorKelayakhunianPascaRenovasi} ({hasilRenovasi.deltaSkor})
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '3px' }}>
            <span>Estimasi RAB Kasar:</span>
            <span style={{ color: 'var(--waspada)', fontWeight: 'bold' }}>Rp {hasilRenovasi.totalEstimasiRabRp.toLocaleString('id-ID')}</span>
          </div>
          <div style={{ fontSize: '10px', color: 'var(--tinta-3)', marginTop: '4px' }}>
            ⚡ {hasilRenovasi.dampak.kelistrikan.pesan}
          </div>
          <div style={{ fontSize: '10px', color: 'var(--tinta-3)' }}>
            🪟 {hasilRenovasi.dampak.ventilasiTermal.pesan}
          </div>
        </div>
      </div>

      {/* 4. Kualitas Air & Drainase (F066 & F067) */}
      <div className="blok" style={{ borderLeft: '4px solid var(--info)' }}>
        <span>Kualitas Air & Drainase (F066 / F067)</span>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '6px', fontSize: '11px' }}>
          <div style={{ background: 'var(--kartu-2)', padding: '6px 8px', borderRadius: '4px' }}>
            <span style={{ color: 'var(--tinta-3)', fontSize: '10px' }}>Risiko Air Minum</span>
            <div style={{ fontWeight: 'bold', color: kualitasAir.tingkatRisiko === 'aman' ? 'var(--aman)' : 'var(--bahaya)', textTransform: 'capitalize' }}>
              {kualitasAir.tingkatRisiko} (TDS 240)
            </div>
          </div>
          <div style={{ background: 'var(--kartu-2)', padding: '6px 8px', borderRadius: '4px' }}>
            <span style={{ color: 'var(--tinta-3)', fontSize: '10px' }}>Drainase & Banjir</span>
            <div style={{ fontWeight: 'bold', color: drainase.bahayaListrikTerdeteksi ? 'var(--bahaya)' : 'var(--aman)' }}>
              {drainase.statusRisiko.replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        <div style={{ marginTop: '6px', fontSize: '10px', color: 'var(--tinta-3)' }}>
          Simulasi Tinggi Genangan Air: <b>{tinggiGenanganSimulasi} cm</b>
          <input
            type="range"
            min="0"
            max="45"
            value={tinggiGenanganSimulasi}
            onChange={(e) => setTinggiGenanganSimulasi(Number(e.target.value))}
            style={{ width: '100%', marginTop: '2px' }}
          />
        </div>
        {drainase.bahayaListrikTerdeteksi && (
          <div style={{ color: 'var(--bahaya)', fontSize: '10px', fontWeight: 'bold', marginTop: '3px' }}>
            ⚠️ Genangan mencapai stop kontak terendah (35 cm)!
          </div>
        )}
      </div>

      {/* 5. Verifikasi Hunian KPR & Eldercare (F046 & F047) */}
      <div className="blok" style={{ borderLeft: '4px solid var(--aman)' }}>
        <span>Verifikasi Hunian & Lansia (F046 / F047)</span>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11px' }}>
          <span>Laporan Hunian BTN (F046):</span>
          <button
            onClick={() => setOptInHunian(!optInHunian)}
            style={{
              padding: '2px 8px',
              borderRadius: '4px',
              border: 'none',
              background: optInHunian ? 'var(--aman)' : 'var(--tinta-2)',
              color: '#fff',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {optInHunian ? '✅ Terhuni (Opt-in)' : 'Nonaktif'}
          </button>
        </div>
        <div style={{ fontSize: '10px', color: 'var(--tinta-3)', marginTop: '2px' }}>
          Privasi F046: Hanya boolean bulanan kasar, tanpa log jam atau kamera.
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11px', borderTop: '1px solid var(--garis-tipis)', paddingTop: '6px' }}>
          <span>Mode Lansia / Eldercare (F047):</span>
          <button
            onClick={() => setEldercareAktif(!eldercareAktif)}
            style={{
              padding: '2px 8px',
              borderRadius: '4px',
              border: 'none',
              background: eldercareAktif ? 'var(--navy)' : 'var(--tinta-2)',
              color: '#fff',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {eldercareAktif ? 'Aktif' : 'Mati'}
          </button>
        </div>
        {eldercareAktif && (
          <div style={{ fontSize: '10px', color: 'var(--info)', marginTop: '2px' }}>
            Ritme terpantau normal. Peringatan hanya dikirim ke kontak keluarga.
          </div>
        )}
      </div>
    </div>
  );
}
