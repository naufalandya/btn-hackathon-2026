/**
 * Panel sisi-teknis: lapisan, kelistrikan, air, termal, perangkat, kepatuhan.
 *
 * Isinya sama dengan versi lama — yang berubah adalah tempatnya. Dulu semua
 * blok ini antre di satu kolom sepanjang 3.000 piksel bersama panel penghuni.
 * Sekarang mereka hanya muncul di halaman Twin, di bawah tab yang sesuai,
 * dan tiap blok punya label manusia dengan kode fitur sebagai catatan kaki.
 */
import { useMemo, useState } from 'react';
import {
  periksaJarakSni, periksaMcbVsKabel, validasiUnit,
  peringkatSirkuitBerisiko, warnaHeatmapBeban, rekomendasikanRetrofit,
  kelompokkanEventKeInsiden, filterLinimasaPeran, formatWaktuLinimasa,
} from '@sigap/shared';
import { useTwin, PRESET_LAYER, BATAS_LAYER_AKTIF, type Layer } from '../store.ts';
import { useUi } from '../KonteksUi.tsx';
import { WARNA_SIRKUIT } from '../Kabel.tsx';
import { WARNA_TERMAL } from '../Termal.tsx';
import { GAYA_STATUS, kunciGaya } from '../Perangkat.tsx';
import { PanelPerangkat } from '../PanelPerangkat.tsx';
import {
  bikinInspeksiPipa, bikinInspeksiSeptic, bikinInspeksiSumur, bikinInspeksiTandon,
} from '../InspeksiMep.tsx';
import { Ikon, type NamaIkon } from '../ui/Ikon.tsx';
import { Banner, Kartu, Kosong, Pil, Seksi, Stat } from '../ui/Primitif.tsx';

const LABEL_LAYER: Record<Layer, { nama: string; ikon: NamaIkon }> = {
  kelistrikan: { nama: 'Jalur listrik', ikon: 'petir' },
  beban: { nama: 'Beban & risiko', ikon: 'gauge' },
  keselamatan: { nama: 'Keselamatan', ikon: 'api' },
  keamanan: { nama: 'Keamanan', ikon: 'kamera' },
  termal: { nama: 'Panas ruangan', ikon: 'termometer' },
  udara: { nama: 'Kualitas udara', ikon: 'angin' },
  air: { nama: 'Jalur air', ikon: 'tetes' },
  energi: { nama: 'Energi', ikon: 'sinyal' },
  perawatan: { nama: 'Perawatan', ikon: 'palu' },
  perangkat: { nama: 'Titik perangkat', ikon: 'kubus' },
};

const SEMUA_LAYER = Object.keys(LABEL_LAYER) as Layer[];

const LABEL_PRESET: Record<string, string> = {
  keselamatan: 'Keselamatan',
  kelistrikan: 'Kelistrikan',
  kelayakhunian: 'Kelayakhunian',
  sanitasi: 'Sanitasi',
};

/* ========================================================================
   Lapisan yang ditampilkan di 3D
   ===================================================================== */

export function PanelLapisan() {
  const t = useTwin();
  return (
    <Seksi
      label="Yang ditampilkan di 3D"
      aksi={
        <span className="pil">{t.layerAktif.size}/{BATAS_LAYER_AKTIF}</span>
      }
      hint="Maksimal tiga lapisan sekaligus — lebih dari itu gambarnya tidak terbaca lagi."
      anak={
        <>
          <div className="tombol-baris bungkus">
            {Object.keys(PRESET_LAYER).map((p) => (
              <button key={p} className="btn-kecil" onClick={() => t.pakaiPreset(p as keyof typeof PRESET_LAYER)}>
                {LABEL_PRESET[p] ?? p}
              </button>
            ))}
          </div>
          <div className="legenda-baris" style={{ marginTop: 'var(--s2)' }}>
            {SEMUA_LAYER.map((l) => (
              <button
                key={l}
                className={t.layerAktif.has(l) ? 'aktif' : ''}
                onClick={() => t.toggleLayer(l)}
                aria-pressed={t.layerAktif.has(l)}
              >
                <Ikon nama={LABEL_LAYER[l].ikon} ukuran={13} />
                {LABEL_LAYER[l].nama}
              </button>
            ))}
          </div>
          {t.pesanLayer && <p className="peringatan">{t.pesanLayer}</p>}

          <div className="segmen penuh" style={{ marginTop: 'var(--s2)' }}>
            <button className={t.modeVisual === 'rumah' ? 'aktif' : ''} onClick={() => t.modeVisual !== 'rumah' && t.toggleModeVisual()}>
              Tampak rumah
            </button>
            <button className={t.modeVisual === 'jalur' ? 'aktif' : ''} onClick={() => t.modeVisual !== 'jalur' && t.toggleModeVisual()}>
              Tembus pandang jalur
            </button>
          </div>
        </>
      }
    />
  );
}

/* ========================================================================
   Legenda jalur MEP — sekarang di panel, dibangun dari data unit
   ===================================================================== */

export function PanelLegendaMep() {
  const t = useTwin();
  const ui = useUi();

  return (
    <Seksi
      label="Legenda jalur instalasi"
      kode="F063"
      hint="Klik warna untuk menyorot jalurnya di 3D. Klik objek di 3D untuk spesifikasinya."
      anak={
        <div className="legenda">
          <div className="legenda-grup">
            <span><Ikon nama="petir" ukuran={12} /> Listrik (conduit NYM)</span>
            <div className="legenda-baris">
              {t.unit.sirkuitListrik.map((c) => (
                <button
                  key={c.id}
                  className={ui.sirkuitTersorot === c.id ? 'aktif' : ''}
                  onClick={() => ui.setSirkuitTersorot(ui.sirkuitTersorot === c.id ? null : c.id)}
                  title={`${c.nama} — MCB ${c.mcbAmpere} A, kabel ${c.kabel.luasMm2} mm²`}
                >
                  <span className="legenda-swatch" style={{ background: WARNA_SIRKUIT[c.id] ?? 'var(--tinta-3)' }} />
                  {c.nama}
                </button>
              ))}
            </div>
          </div>

          <div className="legenda-grup">
            <span><Ikon nama="tetes" ukuran={12} /> Air & sanitasi</span>
            <div className="legenda-baris" style={{ gridTemplateColumns: '1fr' }}>
              {t.unit.jalurPipa.map((p) => (
                <button key={p.id} onClick={() => ui.setItemInspeksi(bikinInspeksiPipa(p))}>
                  <span
                    className="legenda-swatch"
                    style={{ background: p.jenis === 'air_bersih' ? '#0C628F' : '#8A5A1E' }}
                  />
                  {p.jenis === 'air_bersih' ? 'Air bersih' : 'Air kotor'} · {p.bahan} {p.diameterInci}"
                </button>
              ))}
            </div>
          </div>

          <div className="legenda-grup">
            <span><Ikon nama="kubus" ukuran={12} /> Infrastruktur</span>
            <div className="tombol-baris bungkus">
              {t.unit.tandonAir && (
                <button className="btn-kecil" onClick={() => ui.setItemInspeksi(bikinInspeksiTandon(t.unit.tandonAir!))}>
                  Tandon {t.unit.tandonAir.kapasitasLiter} L
                </button>
              )}
              <button className="btn-kecil" onClick={() => ui.setItemInspeksi(bikinInspeksiSeptic(t.unit.septicTank))}>
                Septic tank
              </button>
              <button className="btn-kecil" onClick={() => ui.setItemInspeksi(bikinInspeksiSumur(t.unit.sumberAir))}>
                Sumur & pompa
              </button>
            </div>
          </div>
        </div>
      }
    />
  );
}

/* ========================================================================
   Kelistrikan: beban per sirkuit + peringkat risiko
   ===================================================================== */

export function PanelKelistrikan() {
  const t = useTwin();
  const ui = useUi();
  const peringkat = useMemo(
    () => peringkatSirkuitBerisiko(t.unit.sirkuitListrik),
    [t.unit.sirkuitListrik],
  );

  return (
    <>
      {t.beban && (
        <Seksi
          label="Beban per sirkuit"
          kode="F023"
          hint="Kolom kiri: beban TERPASANG dari as-built (ada untuk 500 unit tanpa sensor). Kolom kanan: yang benar-benar mengalir sekarang."
          anak={
            <>
              <div className="daftar-pilih">
                {t.beban.nominalPerSirkuit.map((n) => {
                  const wattNyata = t.hunian?.bebanSirkuitWatt[n.sirkuitId] ?? 0;
                  return (
                    <button
                      key={n.sirkuitId}
                      className={ui.sirkuitTersorot === n.sirkuitId ? 'aktif' : ''}
                      onClick={() => ui.setSirkuitTersorot(ui.sirkuitTersorot === n.sirkuitId ? null : n.sirkuitId)}
                      title={n.catatan ?? 'Beban terpasang masih di bawah 80% MCB'}
                    >
                      <span className="legenda-swatch" style={{ background: WARNA_SIRKUIT[n.sirkuitId] ?? 'var(--tinta-3)' }} />
                      <span>{n.nama}</span>
                      <em>
                        {Math.round(n.rasioMcb * 100)}% MCB
                        {' · '}
                        <b style={{ color: wattNyata > 0 ? 'var(--aman)' : 'var(--tinta-4)' }}>
                          {wattNyata} W
                        </b>
                      </em>
                    </button>
                  );
                })}
              </div>
              {t.beban.baseline && (
                <p className="catatan">
                  {t.beban.baseline.siap
                    ? `Baseline kebiasaan rumah siap (${t.beban.baseline.jamTerpantau.toFixed(0)} jam, ${t.beban.baseline.sampelDipakai} sampel`
                      + `${t.beban.baseline.sampelDibuang > 0 ? `, ${t.beban.baseline.sampelDibuang} dibuang karena mutu curiga` : ''}).`
                    : `Baseline baru ${t.beban.baseline.jamTerpantau.toFixed(1)} dari 72 jam — tekan H untuk membangkitkan riwayat simulasi.`}
                </p>
              )}
              <p className="catatan">{t.beban.narasi}</p>
            </>
          }
        />
      )}

      <Seksi
        label="Peringkat sirkuit berisiko"
        kode="F025"
        hint="Diurutkan dari rasio beban terhadap batas aman MCB, bukan dari urutan di denah."
        anak={
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {peringkat.map((s, i) => {
              const persen = Math.round(s.rasioMcb * 100);
              const warna = warnaHeatmapBeban(s.rasioMcb, s.kesesuaianMcb !== 'sesuai');
              const terpilih = ui.sirkuitTersorot === s.sirkuitId;
              return (
                <button
                  key={s.sirkuitId}
                  onClick={() => ui.setSirkuitTersorot(terpilih ? null : s.sirkuitId)}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px',
                    minHeight: 0,
                    background: terpilih ? 'var(--navy-soft)' : 'var(--kartu-2)',
                    borderColor: terpilih ? 'var(--navy-garis)' : 'var(--garis-tipis)',
                  }}
                >
                  <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>#{i + 1} {s.nama} · {s.mcbAmpere} A</span>
                    <span className="angka" style={{ color: warna, fontWeight: 700, fontSize: 12.5 }}>{persen}%</span>
                  </span>
                  <span style={{
                    display: 'block', width: '100%', height: 5, marginTop: 6,
                    background: 'var(--kertas-2)', borderRadius: 999, overflow: 'hidden',
                  }}>
                    <span style={{
                      display: 'block', width: `${Math.min(persen, 100)}%`, height: '100%',
                      background: warna, borderRadius: 999, transition: 'width var(--sedang)',
                    }} />
                  </span>
                  <span style={{
                    display: 'flex', justifyContent: 'space-between', marginTop: 4,
                    fontSize: 10.5, color: 'var(--tinta-3)', fontWeight: 500,
                  }}>
                    <span className="angka">{s.arusNominalA} A / {s.mcbAmpere} A · {s.vaNominal} VA</span>
                    <span style={{ color: s.kesesuaianMcb !== 'sesuai' ? 'var(--bahaya)' : 'var(--aman)' }}>
                      {s.kesesuaianMcb !== 'sesuai' ? 'MCB melanggar' : 'MCB sesuai'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        }
      />
    </>
  );
}

/* ========================================================================
   Diagnosa segmen (muncul hanya setelah skenario korsleting)
   ===================================================================== */

export function PanelDiagnosa() {
  const t = useTwin();
  if (!t.diagnosa || (t.diagnosa.pola.length === 0 && !t.diagnosa.sirkuitId)) return null;
  const r = t.diagnosa.rentang;

  return (
    <Kartu
      judul="Diagnosa segmen kabel"
      ikon="petir"
      kode="F026"
      nada="waspada"
      ket={<Pil nada="info">simulasi</Pil>}
      anak={
        <>
          {r?.konsisten ? (
            <>
              <div className="stat waspada">
                <span className="k">Jarak dari panel</span>
                <span className="v">
                  {r.jarakPanelMinM.toFixed(2).replace('.', ',')}–{r.jarakPanelMaksM.toFixed(2).replace('.', ',')}
                  <small>m</small>
                </span>
                <span className="s">jalur {r.jalur.join(', ')} · keyakinan {t.diagnosa.keyakinan}</span>
              </div>
              <p className="catatan">
                Rentang, bukan titik. Angka ini yang dipakai tukang memutuskan di mana membobok.
              </p>
            </>
          ) : (
            <Kosong ikon="cari" judul="Segmen belum bisa ditunjuk" anak="Data pola belum cukup konsisten." />
          )}
          <p className="catatan">{t.diagnosa.narasi}</p>
        </>
      }
    />
  );
}

/* ========================================================================
   Air & sanitasi
   ===================================================================== */

export function PanelAir() {
  const t = useTwin();
  const ui = useUi();
  const pipa = t.unit.jalurPipa;

  return (
    <Seksi
      label="Instalasi air & sanitasi"
      kode="F063"
      anak={
        pipa.length === 0 ? (
          <Kosong ikon="tetes" judul="Jalur pipa belum terdata" anak="Unit ini belum punya rekam as-built perpipaan." />
        ) : (
          <div className="daftar-pilih">
            {pipa.map((p) => (
              <button key={p.id} onClick={() => ui.setItemInspeksi(bikinInspeksiPipa(p))}>
                <Ikon nama="tetes" ukuran={14} />
                <span>{p.jenis === 'air_bersih' ? 'Air bersih' : 'Air kotor'} · {p.diameterInci}"</span>
                <em>{p.keluaran.length} keluaran</em>
              </button>
            ))}
          </div>
        )
      }
    />
  );
}

/* ========================================================================
   Termal & retrofit
   ===================================================================== */

export function PanelTermal() {
  const t = useTwin();
  if (!t.termal || t.termal.ruangan.length === 0) return null;
  const a = t.termal.agregat;

  return (
    <Seksi
      label="Kelayakhunian termal"
      kode="F051"
      hint="Yang dibandingkan antar unit adalah jam di atas 30 °C, bukan suhu sesaat."
      anak={
        <>
          <Stat
            label="Jam di atas 30 °C"
            nilai={a.jamDiAtasAmbang.toFixed(1).replace('.', ',')}
            satuan="jam"
            sub={`dari ${a.jamTerpantau.toFixed(1).replace('.', ',')} jam terpantau${a.layakDisebutHarian ? '' : ' · belum setara angka harian'}`}
            nada={a.jamDiAtasAmbang > 6 ? 'waspada' : 'aman'}
          />
          <div className="daftar-pilih">
            {t.termal.ruangan.map((r) => (
              <button
                key={r.ruanganId}
                className={r.estimasi ? 'estimasi' : ''}
                onClick={() => t.teleport(r.ruanganId)}
                title={r.estimasi ? `Estimasi dari ${r.dasarEstimasi ?? 'ruangan tetangga'}` : 'Terukur sensor'}
              >
                <span className="legenda-swatch" style={{ background: WARNA_TERMAL[r.tingkat] }} />
                <span>{t.unit.ruangan.find((x) => x.id === r.ruanganId)?.nama ?? r.ruanganId}</span>
                <em className="angka">
                  {r.suhuC.toFixed(1).replace('.', ',')}°
                  {r.estimasi ? ' est.' : ''}
                </em>
              </button>
            ))}
          </div>
          <p className="catatan">{t.termal.narasi}</p>
        </>
      }
    />
  );
}

export function PanelRetrofit() {
  const t = useTwin();
  const hasil = useMemo(() => rekomendasikanRetrofit(t.unit, {
    jamDiAtas30: t.termal?.agregat.jamDiAtasAmbang ?? 0,
    orientasiDerajat: t.unit.orientasiUtaraDerajat ?? 0,
  }), [t.unit, t.termal]);

  const prioritas = hasil.rekomendasi.find((r) => r.alasanPrioritas);

  return (
    <Kartu
      judul="Rekomendasi retrofit"
      ikon="matahari"
      kode="F054"
      ket="Angka penurunan suhu adalah estimasi simulasi iklim tropis, bukan jaminan."
      anak={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          {prioritas && (
            <Banner nada="waspada" judul="Prioritas pertama" anak={prioritas.alasanPrioritas} />
          )}

          {hasil.rekomendasi.map((r) => (
            <div key={r.id} style={{
              padding: 'var(--s3)', borderRadius: 'var(--r)',
              background: 'var(--kartu-2)', border: '1px solid var(--garis-tipis)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 600, fontSize: 12.5 }}>
                <span>{r.nama}</span>
                <span className="angka" style={{ color: 'var(--info)' }}>
                  −{r.penurunanSuhuMinC} s/d −{r.penurunanSuhuMaxC} °C
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 4, fontSize: 11, color: 'var(--tinta-3)' }}>
                <span className="angka">Rp {r.biayaEstimasiIdr.toLocaleString('id-ID')}</span>
                <span className="angka">{r.efisiensiPerRupiah} °C per juta rupiah</span>
              </div>
              <div style={{ marginTop: 6 }}>
                <Pil nada={r.butuhIzinStruktur ? 'waspada' : 'aman'}>
                  {r.butuhIzinStruktur ? 'Perlu izin perubahan struktur' : 'Tanpa izin struktur'}
                </Pil>
              </div>
            </div>
          ))}

          <div className="kartu" style={{ padding: 'var(--s3)', background: 'var(--navy-soft)', borderColor: 'var(--navy-garis)' }}>
            <b style={{ fontSize: 12.5, color: 'var(--navy)' }}>{hasil.paketStandarDeveloper.namaPaket}</b>
            <div className="baris-data" style={{ borderColor: 'var(--navy-garis)' }}>
              <span>Investasi paket</span>
              <b>Rp {hasil.paketStandarDeveloper.biayaIdr.toLocaleString('id-ID')}</b>
            </div>
            <div className="baris-data" style={{ borderColor: 'var(--navy-garis)' }}>
              <span>Estimasi turun</span>
              <b>{hasil.paketStandarDeveloper.estimasiTurunC}</b>
            </div>
            <div className="baris-data">
              <span>Angsuran KPR renovasi BTN</span>
              <b>Rp {hasil.simulasiKprRenovasiBtn.angsuranBulananIdr.toLocaleString('id-ID')}/bln</b>
            </div>
            <p className="catatan">
              Tenor {hasil.simulasiKprRenovasiBtn.tenorTahun} tahun · bunga {hasil.simulasiKprRenovasiBtn.bungaTahunanPersen}% per tahun.
            </p>
          </div>
        </div>
      }
    />
  );
}

/* ========================================================================
   Perangkat & slot
   ===================================================================== */

export function PanelPerangkatDaftar() {
  const t = useTwin();
  const slotTerpilih = t.unit.slotPerangkat.find((s) => s.slotId === t.slotDipilih);

  return (
    <>
      <Seksi
        label={`Perangkat (${t.perangkat.length} terdaftar)`}
        kode="F015"
        hint="Warna dan ikon di sini sama persis dengan titik perangkat di 3D."
        anak={
          <div className="tombol-baris bungkus">
            {t.unit.slotPerangkat.map((s) => {
              const p = t.perangkat.find((x) => x.slotId === s.slotId);
              const g = GAYA_STATUS[kunciGaya(p)]!;
              return (
                <button
                  key={s.slotId}
                  className={`btn-kecil${t.slotDipilih === s.slotId ? ' aktif' : ''}`}
                  onClick={() => t.pilihSlot(t.slotDipilih === s.slotId ? null : s.slotId)}
                  style={{ borderLeft: `3px solid ${g.warna}` }}
                  title={g.teks}
                >
                  {s.slotId.replace('s-', '')}
                </button>
              );
            })}
          </div>
        }
      />
      {slotTerpilih && (
        <PanelPerangkat
          slot={slotTerpilih}
          ringkasan={t.perangkat.find((p) => p.slotId === slotTerpilih.slotId)}
          bacaan={t.bacaan[t.perangkat.find((p) => p.slotId === slotTerpilih.slotId)?.deviceId ?? ''] ?? []}
          catatanPerintah={t.catatanPerintah}
          kirimAksi={t.kirimAksi}
        />
      )}
    </>
  );
}

/* ========================================================================
   Kepatuhan: PUIL (E01) & SNI 2398
   ===================================================================== */

export function PanelKepatuhan() {
  const t = useTwin();
  const validasi = useMemo(() => validasiUnit(t.unit), [t.unit]);
  const sni = useMemo(() => periksaJarakSni(t.unit), [t.unit]);
  const e01 = useMemo(
    () => t.unit.sirkuitListrik
      .map((c) => ({ c, p: periksaMcbVsKabel(c.mcbAmpere, c.kabel.luasMm2) }))
      .filter((x) => x.p.tingkat !== 'sesuai'),
    [t.unit],
  );

  return (
    <Kartu
      judul="Kepatuhan unit ini"
      ikon="perisai"
      kode="F028/F065"
      nada={e01.length > 0 || sni.status !== 'patuh' ? 'waspada' : 'aman'}
      anak={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s2)' }}>
          <Stat label="Kelengkapan data as-built" nilai={validasi.kelengkapanPersen} satuan="%" />

          {e01.length === 0 ? (
            <Banner nada="aman" judul="PUIL 2011 — MCB sesuai kabel" anak="Tidak ada sirkuit dengan MCB melebihi kemampuan hantar arus kabelnya." />
          ) : (
            e01.map(({ c, p }) => (
              <Banner
                key={c.id}
                nada={p.tingkat === 'pelanggaran' ? 'bahaya' : 'waspada'}
                judul={`E01 ${p.tingkat} — ${c.nama}`}
                anak={p.pesan}
              />
            ))
          )}

          <Banner
            nada={sni.status === 'patuh' ? 'aman' : 'bahaya'}
            judul={`SNI 2398:2017 — ${sni.status}`}
            anak={sni.pesan}
          />

          {t.unit.catatanPenyimpangan && (
            <Banner nada="waspada" judul="Penyimpangan tercatat" anak={t.unit.catatanPenyimpangan} />
          )}
        </div>
      }
    />
  );
}

/* ========================================================================
   Linimasa & pemutaran ulang insiden
   ===================================================================== */

export function PanelLinimasa() {
  const t = useTwin();
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const daftar = useMemo(
    () => filterLinimasaPeran(kelompokkanEventKeInsiden(t.daftarLinimasa), t.peran),
    [t.daftarLinimasa, t.peran],
  );

  return (
    <Kartu
      judul="Jejak aktivitas"
      ikon="jam"
      kode="F045"
      ket={`${daftar.length} insiden`}
      anak={
        <>
          {t.peran !== 'penghuni' && (
            <p className="catatan" style={{ marginTop: 0, marginBottom: 'var(--s2)' }}>
              Aktivitas harian disembunyikan untuk peran {t.peran}. Hanya insiden
              keselamatan yang ditampilkan.
            </p>
          )}

          {daftar.length === 0 ? (
            <Kosong ikon="jam" judul="Belum ada insiden tercatat" anak="Jalankan skenario di halaman Panggung untuk mengisi linimasa." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {daftar.map((ins) => {
                const buka = terbuka === ins.id;
                const nada = ins.tingkat === 'kritis' ? 'bahaya' : ins.tingkat === 'waspada' ? 'waspada' : 'info';
                return (
                  <div key={ins.id} className="kartu" style={{ padding: 'var(--s3)', boxShadow: 'none' }}>
                    <button
                      onClick={() => setTerbuka(buka ? null : ins.id)}
                      style={{
                        display: 'flex', width: '100%', justifyContent: 'space-between',
                        alignItems: 'flex-start', gap: 8, background: 'none', border: 0,
                        padding: 0, minHeight: 0, textAlign: 'left',
                      }}
                      aria-expanded={buka}
                    >
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 12.5 }}>
                          <span className={`pil ${nada}`} style={{ padding: '1px 7px' }}>{ins.tingkat}</span>
                          {ins.judul}
                        </span>
                        <span style={{ display: 'block', fontSize: 11, color: 'var(--tinta-3)', marginTop: 3 }}>
                          {formatWaktuLinimasa(ins.mulaiTs)} · {ins.sumber} · {ins.ringkasan}
                        </span>
                      </span>
                      <Ikon nama={buka ? 'panahAtas' : 'panahBawah'} ukuran={14} />
                    </button>

                    {buka && (
                      <div style={{ marginTop: 'var(--s3)', paddingTop: 'var(--s2)', borderTop: '1px solid var(--garis-tipis)' }}>
                        {ins.events.map((e) => (
                          <div key={e.id} style={{
                            fontSize: 11, color: 'var(--tinta-2)', paddingLeft: 10, marginBottom: 4,
                            borderLeft: '2px solid var(--navy-garis)',
                          }}>
                            <span className="angka redup" style={{ marginRight: 6 }}>{formatWaktuLinimasa(e.ts)}</span>
                            {e.narasi}
                          </div>
                        ))}
                        {ins.bisaDiputarUlang && (
                          <button
                            className="btn-utama btn-penuh btn-kecil"
                            style={{ marginTop: 'var(--s2)' }}
                            onClick={() => t.putarUlangInsiden(ins)}
                          >
                            <Ikon nama="main" ukuran={12} /> Putar ulang di 3D
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      }
    />
  );
}
