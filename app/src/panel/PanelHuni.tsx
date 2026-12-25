/**
 * Panel sisi-penghuni.
 *
 * Satu aturan bahasa berlaku di seluruh berkas ini: tidak ada istilah yang
 * tidak dipakai orang di rumah. "Sirkuit cabang kamar 10 A" jadi "Colokan
 * kamar". "Rasio MCB 92%" jadi "hampir penuh". Angka teknisnya tidak hilang —
 * ia pindah ke halaman Twin, tempat orang yang butuh akan mencarinya.
 */
import { useState } from 'react';
import {
  DAFTAR_MODE_RUMAH, INFO_MODE_RUMAH, fiturVarian, periksaPagar,
} from '@sigap/shared';
import { useTwin } from '../store.ts';
import { useUi } from '../KonteksUi.tsx';
import { FeedKamera } from '../FeedKamera.tsx';
import { Ikon, type NamaIkon } from '../ui/Ikon.tsx';
import { Banner, Kartu, Kosong, Pil, Seksi, Stat, type Nada } from '../ui/Primitif.tsx';

const NADA_TINGKAT: Record<string, Nada> = {
  normal: 'aman', waspada: 'waspada', bahaya: 'bahaya', kritis: 'bahaya',
};

const IKON_MODE: Record<string, NamaIkon> = {
  di_rumah: 'rumah', pergi: 'kunci', tidur: 'jam',
  liburan: 'kalender', renovasi: 'palu',
};

/* ========================================================================
   Status besar: satu kalimat yang menjawab "rumah saya aman tidak?"
   ===================================================================== */

export function PanelStatusRumah() {
  const t = useTwin();
  const terburuk = t.temuan.reduce<string>((akk, x) => {
    const urut = ['normal', 'waspada', 'bahaya', 'kritis'];
    return urut.indexOf(x.tingkat) > urut.indexOf(akk) ? x.tingkat : akk;
  }, 'normal');

  const aman = t.temuan.length === 0;
  const nada: Nada = aman ? 'aman' : NADA_TINGKAT[terburuk] ?? 'waspada';

  return (
    <div
      className="kartu"
      style={{
        padding: 'var(--s5)',
        background: `var(--${nada}-soft)`,
        borderColor: `var(--${nada}-garis)`,
        display: 'flex', alignItems: 'center', gap: 'var(--s4)',
      }}
    >
      <span style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 46, height: 46, borderRadius: 999,
        background: `var(--${nada})`, color: '#fff', flex: '0 0 auto',
      }}>
        <Ikon nama={aman ? 'perisai' : 'peringatan'} ukuran={24} />
      </span>
      <div style={{ minWidth: 0 }}>
        <h3 style={{ fontSize: 18, color: `var(--${nada})` }}>
          {aman ? 'Rumah dalam keadaan aman' : `Ada ${t.temuan.length} hal yang perlu ditangani`}
        </h3>
        <p style={{ fontSize: 12.5, color: 'var(--tinta-2)', marginTop: 3 }}>
          {aman
            ? 'Tidak ada peringatan aktif dari sensor maupun dari pemeriksaan instalasi.'
            : 'Buka tindakan di bawah. Yang paling mendesak diletakkan paling atas.'}
        </p>
      </div>
    </div>
  );
}

/* ========================================================================
   Temuan aktif — tindakan dulu, penjelasan kemudian.
   ===================================================================== */

export function PanelTemuanAktif({ ringkas }: { ringkas?: boolean }) {
  const t = useTwin();
  if (t.temuan.length === 0) return null;

  const namaRuangan = (id: string | null) =>
    id ? t.unit.ruangan.find((r) => r.id === id)?.nama ?? id : null;

  return (
    <Kartu
      judul="Perlu tindakan sekarang"
      ikon="peringatan"
      nada="bahaya"
      kode="F034"
      ket={`${t.temuan.length} temuan aktif`}
      anak={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s3)' }}>
          {t.temuan.map((x) => {
            const nada = NADA_TINGKAT[x.tingkat] ?? 'waspada';
            const ruang = namaRuangan(x.ruangan);
            return (
              <div
                key={x.id}
                style={{
                  padding: 'var(--s3)',
                  borderRadius: 'var(--r)',
                  background: `var(--${nada}-soft)`,
                  border: `1px solid var(--${nada}-garis)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Pil nada={nada} titik>{x.jenis.toUpperCase()} · {x.tingkat}</Pil>
                  {ruang && <span style={{ fontSize: 12, fontWeight: 600 }}>di {ruang}</span>}
                  <Pil nada={x.sumber === 'fisik' ? 'aman' : 'info'}>{x.sumber}</Pil>
                </div>

                <p style={{ fontSize: 13, fontWeight: 600, margin: '8px 0 4px', color: `var(--${nada})` }}>
                  {x.jenis === 'gas'
                    ? 'Buka pintu dan jendela. Jangan sentuh sakelar apa pun.'
                    : 'Keluar lewat jalur yang tidak terdampak.'}
                </p>

                {!ringkas && (
                  <p className="catatan" style={{ margin: 0 }}>
                    Bacaan {x.nilai.toFixed(1)}
                    {x.mutu !== 'ok' && ` · mutu data ${x.mutu}`}
                    {x.diakuiOleh && ` · sudah diakui ${x.diakuiOleh}`}
                    {x.menungguKonfirmasi && ' · menunggu konfirmasi aman'}
                  </p>
                )}

                <div className="tombol-baris" style={{ marginTop: 'var(--s2)' }}>
                  {!x.diakuiOleh && !x.menungguKonfirmasi && (
                    <button onClick={() => t.akuiTemuan(x.id)}>Saya sudah tahu</button>
                  )}
                  {x.menungguKonfirmasi && (
                    <button className="btn-utama" onClick={() => t.konfirmasiAman(x.id)}>
                      <Ikon nama="cek" ukuran={14} /> Sudah aman
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      }
    />
  );
}

/* ========================================================================
   Mode rumah + intrusi
   ===================================================================== */

export function PanelModeRumah() {
  const t = useTwin();
  return (
    <Seksi
      label="Mode rumah"
      kode="F044"
      hint="Mode mengubah apa yang dianggap wajar oleh sistem — bukan sekadar label."
      anak={
        <>
          <div className="tombol-baris bungkus">
            {DAFTAR_MODE_RUMAH.map((m) => {
              const info = INFO_MODE_RUMAH[m];
              return (
                <button
                  key={m}
                  className={t.modeRumah === m ? 'aktif' : ''}
                  onClick={() => t.setModeRumah(m)}
                  title={info.keterangan}
                >
                  <Ikon nama={IKON_MODE[m] ?? 'rumah'} ukuran={14} />
                  {info.label}
                </button>
              );
            })}
          </div>
          {t.statusIntrusi?.terdeteksi && (
            <Banner
              nada={t.statusIntrusi.tingkat === 'alarm' ? 'bahaya' : 'waspada'}
              judul={`${t.statusIntrusi.tingkat.toUpperCase()} · keyakinan ${t.statusIntrusi.keyakinan}`}
              anak={t.statusIntrusi.ringkasan}
            />
          )}
        </>
      }
    />
  );
}

/* ========================================================================
   Pintu, colokan, kamera — kontrol yang benar-benar bisa ditekan.
   ===================================================================== */

export function PanelPintu() {
  const t = useTwin();
  const ui = useUi();
  const nama = (id: string) => (id === 'luar' ? 'Luar' : t.unit.ruangan.find((r) => r.id === id)?.nama ?? id);

  const pintuTerbuka = (b: (typeof t.unit.bukaan)[number]): boolean => {
    if (!b.kontrolSlotId) return t.pintuSimulasi[b.id] ?? false;
    const r = t.perangkat.find((p) => p.slotId === b.kontrolSlotId);
    return typeof r?.reported.set_servo === 'number' && r.reported.set_servo >= 45;
  };

  const daftar = t.unit.bukaan.filter((b) => b.tipe === 'pintu' || b.tipe === 'pintu_garasi');

  return (
    <Seksi
      label="Pintu & akses"
      kode="F126"
      hint="Pintu bergaris putus-putus hanya tampilan 3D — belum ada motor yang bisa diperintah."
      anak={
        <div className="daftar-pilih">
          {daftar.map((b) => {
            const nyata = b.kontrolSlotId !== null;
            const terbuka = pintuTerbuka(b);
            return (
              <button
                key={b.id}
                className={nyata ? '' : 'estimasi'}
                onClick={() => ui.beriToast(t.togglePintu(b.id).alasan)}
                title={nyata ? 'Aktuator nyata — status menunggu konfirmasi perangkat' : 'Tanpa aktuator, hanya tampilan'}
              >
                <Ikon nama="pintu" ukuran={14} />
                <span>{nama(b.dariRuangan)} → {nama(b.keRuangan)}</span>
                <em>{terbuka ? 'terbuka' : 'tertutup'}</em>
              </button>
            );
          })}
        </div>
      }
    />
  );
}

export function PanelColokan() {
  const t = useTwin();
  const ui = useUi();
  const outlet = t.unit.sirkuitListrik
    .flatMap((c) => c.titikBeban)
    .filter((tb) => tb.jenis === 'outlet');

  return (
    <Seksi
      label="Colokan pintar"
      kode="F126"
      hint="Hanya titik dengan smart plug yang bisa dimatikan satu-satu. Sisanya ikut sakelar sirkuit."
      anak={
        <div className="daftar-pilih">
          {outlet.map((tb) => {
            const nyata = tb.kontrolSlotId !== null;
            const r = nyata ? t.perangkat.find((p) => p.slotId === tb.kontrolSlotId) : undefined;
            const nyala = r?.reported.set_relay === 'on';
            return (
              <button
                key={tb.id}
                className={nyata ? '' : 'estimasi'}
                onClick={() => {
                  // F038: saat latihan gas berjalan, menyentuh sakelar ADALAH
                  // aksi yang sedang diuji -- dicatat sebelum perintahnya jalan.
                  if (ui.sesiLatihan?.jenisSkenario === 'gas_lpg') ui.aksiLatihan('nyalakan_sakelar');
                  ui.beriToast(t.toggleTitikBeban(tb.id).alasan);
                }}
                title={nyata ? 'Smart plug individual' : 'Hanya bisa lewat MCB sirkuit'}
              >
                <Ikon nama="stekker" ukuran={14} />
                <span style={{ textTransform: 'capitalize' }}>
                  {tb.id.replace('t-outlet-', '').replace('t-', '').replace(/-/g, ' ')}
                </span>
                <em>{nyata ? (nyala ? 'nyala' : 'mati') : `${tb.vaNominal} VA`}</em>
              </button>
            );
          })}
        </div>
      }
    />
  );
}

export function PanelKamera() {
  const t = useTwin();
  const ui = useUi();
  const pagar = periksaPagar(t.peran, 'lihat_feed_kamera');
  const terpilih = t.unit.kamera.find((k) => k.id === t.kameraDipilih) ?? null;
  const varian = t.unit.kepemilikan.statusSubsidi ?? 'FLPP';

  return (
    <Seksi
      label="Kamera privat"
      kode="F125"
      anak={
        <>
          {t.unit.kamera.length === 0 ? (
            <Kosong
              ikon="kamera"
              judul="Unit ini tidak memasang kamera"
              anak={`Varian ${varian} standar mengutamakan privasi dan biaya. Tersedia di varian KPP/komersial, atau tambahkan manual.`}
            />
          ) : (
            <div className="daftar-pilih">
              {t.unit.kamera.map((k) => (
                <button
                  key={k.id}
                  className={`${t.kameraDipilih === k.id ? 'aktif' : ''}${!k.terhubungSistem ? ' estimasi' : ''}`}
                  onClick={() => t.pilihKamera(t.kameraDipilih === k.id ? null : k.id)}
                  title={!k.terhubungSistem
                    ? 'Dudukan terpasang, belum terhubung ke sistem'
                    : pagar.diizinkan ? 'Klik untuk lihat tayangan' : pagar.alasan}
                >
                  <Ikon nama="kamera" ukuran={14} />
                  <span>{k.jenis === 'luar' ? 'Luar' : 'Dalam'} · {k.id}</span>
                  <em>{!k.terhubungSistem ? 'belum terhubung' : !k.aktif ? 'nonaktif' : 'aktif'}</em>
                </button>
              ))}
            </div>
          )}

          {!pagar.diizinkan && t.kameraDipilih && <p className="peringatan">{pagar.alasan}</p>}
          {pagar.diizinkan && terpilih?.terhubungSistem && (
            <FeedKamera key={terpilih.id} kamera={terpilih} geo={t.geometri} unit={t.unit} />
          )}
          {terpilih && !terpilih.terhubungSistem && (
            <p className="catatan">
              Dudukan sudah dipasang pengembang tapi belum diaktifkan — tidak ada tayangan,
              bukan berarti rusak.
            </p>
          )}

          <div className="tombol-baris bungkus khusus-teknis flex" style={{ marginTop: 'var(--s2)' }}>
            <button className="btn-kecil" onClick={() => ui.beriToast(t.tambahKamera('luar', 'luar').alasan)}>
              <Ikon nama="tambah" ukuran={12} /> Kamera luar
            </button>
            <button className="btn-kecil" onClick={() => ui.beriToast(t.tambahKamera('dalam', 'r-ruang-tamu').alasan)}>
              <Ikon nama="tambah" ukuran={12} /> Kamera dalam
            </button>
            {terpilih && (
              <>
                <button className="btn-kecil" onClick={() => ui.beriToast(t.toggleKoneksiKamera(terpilih.id).alasan)}>
                  {terpilih.terhubungSistem ? 'Putuskan' : 'Hubungkan'}
                </button>
                <button className="btn-kecil btn-danger" onClick={() => ui.beriToast(t.hapusKamera(terpilih.id).alasan)}>
                  <Ikon nama="sampah" ukuran={12} /> Hapus
                </button>
              </>
            )}
          </div>
        </>
      }
    />
  );
}

/* ========================================================================
   Ringkasan listrik & panas versi penghuni
   ===================================================================== */

export function PanelRingkasHunian() {
  const t = useTwin();
  const sirkuitPenuh = t.beban?.nominalPerSirkuit.filter((n) => n.rasioMcb >= 0.8) ?? [];
  const jamPanas = t.termal?.agregat.jamDiAtasAmbang ?? 0;

  return (
    <div className="stat-grid">
      <Stat
        label="Colokan paling padat"
        nilai={sirkuitPenuh.length === 0 ? 'Aman' : sirkuitPenuh.length}
        sub={sirkuitPenuh.length === 0 ? 'semua di bawah 80%' : `${sirkuitPenuh[0]!.nama} hampir penuh`}
        nada={sirkuitPenuh.length === 0 ? 'aman' : 'waspada'}
      />
      <Stat
        label="Jam di atas 30°C"
        nilai={jamPanas.toFixed(1).replace('.', ',')}
        satuan="jam"
        sub={t.termal?.agregat.layakDisebutHarian ? 'setara angka harian' : 'belum setara angka harian'}
        nada={jamPanas > 6 ? 'waspada' : 'aman'}
      />
      <Stat
        label="Sensor terpasang"
        nilai={t.perangkat.length}
        sub={`${t.perangkat.filter((p) => p.sumber === 'fisik').length} fisik · ${t.perangkat.filter((p) => p.sumber === 'simulasi').length} simulasi`}
      />
    </div>
  );
}

/* ========================================================================
   Varian hunian (FLPP / KPP / komersial)
   ===================================================================== */

export function PanelVarian() {
  const t = useTwin();
  const [varian] = useState(['FLPP', 'KPP', 'komersial'] as const);
  const kini = t.unit.kepemilikan.statusSubsidi;
  return (
    <Seksi
      label="Varian hunian"
      kode="F125"
      hint={fiturVarian(kini).label}
      anak={
        <div className="segmen penuh">
          {varian.map((v) => (
            <button key={v} className={kini === v ? 'aktif' : ''} onClick={() => t.setVarianDemo(v)}>
              {v}
            </button>
          ))}
        </div>
      }
    />
  );
}
