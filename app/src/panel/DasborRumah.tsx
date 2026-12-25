/**
 * Dasbor Kondisi Rumah — tampilan utama penghuni.
 *
 * Menjawab empat pertanyaan yang tidak bisa dijawab oleh angka sesaat:
 *   1. Apa yang sedang menyala di rumah saya sekarang?
 *   2. Kapan terakhir air dipakai, dan adakah yang lupa ditutup?
 *   3. Jam berapa listrik paling boros, dan alat mana penyebabnya?
 *   4. Apakah ada bahaya — gas, asap, panas, orang asing?
 *
 * Semua angka di sini datang dari `MesinHunian` di server, yang menyuntikkan
 * kebiasaan rumah ke node simulasi dan membiarkannya keluar sebagai telemetri
 * biasa. Tidak ada satu pun angka yang dikarang di komponen ini.
 */
import { useMemo } from 'react';
import { periksaPagar, type RingkasPerangkat, type TitikJam } from '@sigap/shared';
import { useTwin, type BacaanMetrik } from '../store.ts';
import { useUi } from '../KonteksUi.tsx';
import { FeedKamera } from '../FeedKamera.tsx';
import { Ikon, type NamaIkon } from '../ui/Ikon.tsx';
import { Banner, Kartu, Kosong, Pil, Stat, type Nada } from '../ui/Primitif.tsx';

/* ---------------------------------------------------------------- utilitas */

const IKON_ALAT: Record<string, NamaIkon> = {
  kulkas: 'kubus', 'rice-cooker': 'stekker', 'kompor-lpg': 'api',
  'pompa-air': 'tetes', 'shower-mandi': 'tetes', 'keran-dapur': 'tetes',
  'mesin-cuci': 'putar', 'keran-taman': 'tetes', tv: 'kamera',
  'lampu-tamu': 'matahari', 'lampu-teras': 'matahari', 'kipas-kamar': 'angin',
  'ac-kamar-1': 'angin', setrika: 'petir', dispenser: 'tetes',
};

/** "12 menit lalu", "3 jam lalu", "kemarin 19.40". */
function sejak(ts: number | null, sekarang: number): string {
  if (ts === null) return 'belum pernah';
  const menit = Math.round((sekarang - ts) / 60_000);
  if (menit < 1) return 'barusan';
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.round(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const d = new Date(ts);
  return `${Math.round(jam / 24)} hari lalu, ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
}

function jamTeks(j: number): string {
  return `${String(j).padStart(2, '0')}.00`;
}

/* ------------------------------------------------------------------ grafik */

/**
 * Grafik batang 24 jam. Dibuat dengan div, bukan pustaka chart — satu
 * dependensi lagi bukan harga yang pantas untuk 24 batang, dan ini tetap
 * jalan saat booth tanpa internet.
 */
function Grafik24Jam({ profil, metrik }: { profil: readonly TitikJam[]; metrik: 'watt' | 'liter' }) {
  const maks = Math.max(1, ...profil.map((p) => p[metrik]));
  const puncak = profil.reduce((a, b) => (b[metrik] > a[metrik] ? b : a), profil[0]!);
  const satuan = metrik === 'watt' ? 'W' : 'L';

  return (
    <div className="grafik24">
      <div className="grafik24-batang">
        {profil.map((p) => {
          const tinggi = Math.max(2, (p[metrik] / maks) * 100);
          const ini = p.ts === puncak.ts && p[metrik] > 0;
          return (
            <div
              key={p.ts}
              className={`grafik24-sel${ini ? ' puncak' : ''}`}
              title={`${jamTeks(p.jam)} — ${p[metrik]} ${satuan}`}
            >
              <span style={{ height: `${tinggi}%` }} />
            </div>
          );
        })}
      </div>
      <div className="grafik24-sumbu">
        <span>{jamTeks(profil[0]!.jam)}</span>
        <span>24 jam terakhir · puncak {puncak[metrik]} {satuan} pukul {jamTeks(puncak.jam)}</span>
        <span>sekarang</span>
      </div>
    </div>
  );
}

/* ================================================================= dasbor */

export function DasborRumah() {
  const t = useTwin();
  const ui = useUi();
  const h = t.hunian;

  const sekarang = h?.sekarangTs ?? Date.now();
  const aktif = useMemo(
    () => (h?.pemakaian ?? []).filter((r) => r.sedangAktif),
    [h],
  );
  const seringDipakai = useMemo(
    () => [...(h?.pemakaian ?? [])]
      .filter((r) => !r.perangkat.siaga)
      .sort((a, b) => b.menitPerHari - a.menitPerHari)
      .slice(0, 6),
    [h],
  );

  if (!h) {
    return <Kosong ikon="info" judul="Data kebiasaan rumah belum siap" anak="Tunggu satu putaran telemetri." />;
  }

  const temuanTerburuk = t.temuan.length > 0;
  const bocor = h.air.dugaanBocor.length > 0;
  const gasPpm = bacaMetrik(t.bacaan, 'gas_lpg_ppm');
  const coPpm = bacaMetrik(t.bacaan, 'co_ppm');
  const suhuTerpanas = useMemo(() => {
    return t.termal?.ruangan.reduce<{ nama: string; suhu: number } | null>((akk, r) => {
      const nama = t.unit.ruangan.find((x) => x.id === r.ruanganId)?.nama ?? r.ruanganId;
      return akk === null || r.suhuC > akk.suhu ? { nama, suhu: r.suhuC } : akk;
    }, null) ?? null;
  }, [t.termal, t.unit.ruangan]);

  return (
    <div className="dasbor">

      {/* --- 1. Status besar --------------------------------------------- */}
      <StatusUtama adaTemuan={temuanTerburuk} adaBocor={bocor} />

      {/* --- 2. Empat angka yang paling sering ditanya -------------------- */}
      <div className="dasbor-angka">
        <Stat
          label="Listrik sekarang"
          nilai={h.listrik.wattSekarang}
          satuan="W"
          sub={`${h.jumlahAktif} alat menyala`}
          nada={h.listrik.wattSekarang > 1100 ? 'waspada' : 'netral'}
        />
        <Stat
          label="Listrik hari ini"
          nilai={h.listrik.kwhHariIni.toFixed(1).replace('.', ',')}
          satuan="kWh"
          sub={`puncak pukul ${jamTeks(h.listrik.jamPuncak)}`}
        />
        <Stat
          label="Air hari ini"
          nilai={h.air.literHariIni}
          satuan="L"
          sub={h.air.sedangMengalir ? 'sedang mengalir' : `terakhir ${sejak(h.air.terakhirTs, sekarang)}`}
          nada={bocor ? 'waspada' : 'netral'}
        />
        <Stat
          label="Ruangan terpanas"
          nilai={suhuTerpanas ? suhuTerpanas.suhu.toFixed(1).replace('.', ',') : '—'}
          satuan="°C"
          sub={suhuTerpanas?.nama ?? 'belum ada pengukuran'}
          nada={(suhuTerpanas?.suhu ?? 0) > 32 ? 'waspada' : 'netral'}
        />
      </div>

      {/* --- 3. Keselamatan: gas, CO, asap -------------------------------- */}
      <section className="grid-3">
        <UbinBahaya
          ikon="api"
          judul="Gas LPG"
          nilai={gasPpm === null ? '—' : `${Math.round(gasPpm)} ppm`}
          aman={gasPpm !== null && gasPpm < 400}
          ket={h.sedangMemasak
            ? 'Naik karena kompor sedang menyala — ini wajar saat memasak.'
            : 'Di bawah ambang waspada. Dapur tidak sedang memasak.'}
        />
        <UbinBahaya
          ikon="angin"
          judul="Karbon monoksida"
          nilai={coPpm === null ? '—' : `${Math.round(coPpm)} ppm`}
          aman={coPpm !== null && coPpm < 25}
          ket="Gas tidak berbau dari pembakaran kompor yang tidak sempurna."
        />
        <UbinBahaya
          ikon="tetes"
          judul="Aliran air"
          nilai={bocor ? `${h.air.dugaanBocor.length} janggal` : 'Wajar'}
          aman={!bocor}
          ket={h.air.narasi}
        />
      </section>

      {/* --- 4. Grafik pemakaian ------------------------------------------ */}
      <section className="grid-2">
        <Kartu
          judul="Pemakaian listrik"
          ikon="petir"
          kode="F071"
          ket={h.listrik.narasi}
          anak={
            <>
              <Grafik24Jam profil={h.profil} metrik="watt" />
              <div className="dasbor-penyumbang">
                {h.listrik.penyumbang.map((p) => (
                  <div key={p.perangkatId} className="dasbor-bar">
                    <span className="dasbor-bar-nama">{p.nama}</span>
                    <span className="dasbor-bar-rel">
                      <span style={{ width: `${p.persen}%` }} />
                    </span>
                    <span className="dasbor-bar-nilai angka">{p.kwh.toFixed(2)} kWh</span>
                  </div>
                ))}
              </div>
            </>
          }
        />
        <Kartu
          judul="Pemakaian air"
          ikon="tetes"
          kode="F061"
          ket={h.air.sedangMengalir
            ? 'Air sedang mengalir sekarang.'
            : `Terakhir dipakai ${sejak(h.air.terakhirTs, sekarang)}.`}
          anak={
            <>
              <Grafik24Jam profil={h.profil} metrik="liter" />
              {bocor ? (
                <Banner
                  nada="waspada"
                  judul="Ada aliran air yang janggal"
                  anak={
                    <>
                      {h.air.narasi}
                      <ul style={{ marginTop: 6 }}>
                        {h.air.dugaanBocor.slice(0, 3).map((s) => (
                          <li key={s.id}>
                            {namaAlat(h.pemakaian, s.perangkatId)} ·{' '}
                            {Math.round((s.selesaiTs - s.mulaiTs) / 60_000)} menit, mulai{' '}
                            {new Date(s.mulaiTs).getHours().toString().padStart(2, '0')}.
                            {new Date(s.mulaiTs).getMinutes().toString().padStart(2, '0')}
                          </li>
                        ))}
                      </ul>
                    </>
                  }
                />
              ) : (
                <Banner nada="aman" judul="Tidak ada aliran janggal" anak={h.air.narasi} />
              )}
            </>
          }
        />
      </section>

      {/* --- 5. Alat: sedang menyala & paling sering ---------------------- */}
      <section className="grid-2">
        <Kartu
          judul="Sedang menyala"
          ikon="stekker"
          ket={`${aktif.length} dari ${h.pemakaian.length} alat`}
          anak={
            aktif.length === 0
              ? <Kosong ikon="cekLingkaran" judul="Rumah sedang hening" anak="Tidak ada alat yang menyala." />
              : <DaftarAlat baris={aktif} sekarang={sekarang} tampilkanDaya />
          }
        />
        <Kartu
          judul="Paling sering dipakai"
          ikon="jam"
          ket="Rata-rata per hari, dari tiga hari terakhir"
          anak={<DaftarAlat baris={seringDipakai} sekarang={sekarang} />}
        />
      </section>

      {/* --- 6. Kamera ---------------------------------------------------- */}
      <PanelKameraDasbor />

      <p className="catatan" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Ikon nama="info" ukuran={13} />
        Seluruh angka di halaman ini berasal dari node <b>simulasi</b> yang mengirim
        telemetri lewat jalur yang sama dengan perangkat fisik.
        {ui.modeTeknis && ' Sumber: MesinHunian → NodeSimulasi → EventBus.'}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------- sub-bagian */

function StatusUtama({ adaTemuan, adaBocor }: { adaTemuan: boolean; adaBocor: boolean }) {
  const t = useTwin();
  const nada: Nada = adaTemuan ? 'bahaya' : adaBocor ? 'waspada' : 'aman';
  const judul = adaTemuan
    ? `Ada ${t.temuan.length} hal yang perlu ditangani`
    : adaBocor
      ? 'Rumah aman, tapi ada pemakaian air yang janggal'
      : 'Rumah dalam keadaan aman';
  const ket = adaTemuan
    ? 'Buka daftar tindakan di panel kanan. Yang paling mendesak ada di paling atas.'
    : adaBocor
      ? 'Tidak ada bahaya keselamatan. Periksa keran yang mungkin lupa ditutup.'
      : 'Tidak ada peringatan aktif dari sensor maupun dari pemeriksaan instalasi.';

  return (
    <div className="dasbor-status" style={{ background: `var(--${nada}-soft)`, borderColor: `var(--${nada}-garis)` }}>
      <span className="dasbor-status-ikon" style={{ background: `var(--${nada})` }}>
        <Ikon nama={adaTemuan ? 'peringatan' : adaBocor ? 'tetes' : 'perisai'} ukuran={26} />
      </span>
      <div style={{ minWidth: 0 }}>
        <h2 style={{ fontSize: 19, color: `var(--${nada})` }}>{judul}</h2>
        <p style={{ fontSize: 13, color: 'var(--tinta-2)', marginTop: 3 }}>{ket}</p>
      </div>
      <div className="dasbor-status-pil">
        <Pil nada="navy">{t.unit.alamat.cluster} · Blok {t.unit.alamat.blok}{t.unit.alamat.nomor}</Pil>
        <Pil>{t.unit.kepemilikan.statusSubsidi ?? 'FLPP'}</Pil>
      </div>
    </div>
  );
}

function UbinBahaya({
  ikon, judul, nilai, aman, ket,
}: { ikon: NamaIkon; judul: string; nilai: string; aman: boolean; ket: string }) {
  const nada: Nada = aman ? 'aman' : 'waspada';
  return (
    <div className="kartu ubin-bahaya" style={{ borderLeft: `3px solid var(--${nada})` }}>
      <div className="ubin-bahaya-atas">
        <span className="ubin-bahaya-ikon" style={{ background: `var(--${nada}-soft)`, color: `var(--${nada})` }}>
          <Ikon nama={ikon} ukuran={17} />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <span className="label-seksi">{judul}</span>
          <div className="angka ubin-bahaya-nilai">{nilai}</div>
        </div>
        <Pil nada={nada} titik>{aman ? 'aman' : 'perhatikan'}</Pil>
      </div>
      <p className="catatan">{ket}</p>
    </div>
  );
}

function DaftarAlat({
  baris, sekarang, tampilkanDaya,
}: { baris: readonly RingkasPerangkat[]; sekarang: number; tampilkanDaya?: boolean }) {
  return (
    <div className="daftar-alat">
      {baris.map((r) => (
        <div key={r.perangkat.id} className="alat-baris">
          <span className="alat-ikon" style={{ color: r.sedangAktif ? 'var(--aman)' : 'var(--tinta-3)' }}>
            <Ikon nama={IKON_ALAT[r.perangkat.id] ?? 'stekker'} ukuran={15} />
          </span>
          <span className="alat-nama">
            {r.perangkat.nama}
            {r.perangkat.diLuarFlpp && <span className="kode-fitur">di luar FLPP</span>}
          </span>
          <span className="alat-ket">
            {tampilkanDaya
              ? (r.perangkat.dayaWatt > 0 ? `${r.perangkat.dayaWatt} W` : `${r.perangkat.airLpm} L/mnt`)
              : `${Math.round(r.menitPerHari)} mnt/hari`}
          </span>
          <span className="alat-waktu">
            {r.sedangAktif ? <Pil nada="aman" titik>menyala</Pil> : sejak(r.terakhirTs, sekarang)}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Dua kamera, dua keadaan berbeda — dan itu disengaja.
 *
 * Kamera luar sudah terhubung sistem dan menayangkan feed. Kamera dalam baru
 * DUDUKAN: dipasang pengembang, belum diaktifkan. Membedakan "belum terhubung"
 * dari "rusak" adalah hal kecil yang menyelamatkan satu panggilan teknisi.
 */
function PanelKameraDasbor() {
  const t = useTwin();
  const ui = useUi();
  // F125 aturan 2: SATU pemeriksaan pagar, dipakai di mana pun feed muncul.
  // Dasbor tidak boleh jadi jalan kedua yang lupa digerbangi.
  const pagar = periksaPagar(t.peran, 'lihat_feed_kamera');

  if (t.unit.kamera.length === 0) {
    return (
      <Kartu
        judul="Kamera"
        ikon="kamera"
        kode="F125"
        anak={
          <Kosong
            ikon="kamera"
            judul="Unit ini tidak memasang kamera"
            anak={`Varian ${t.unit.kepemilikan.statusSubsidi ?? 'FLPP'} standar mengutamakan privasi dan biaya.`}
          />
        }
      />
    );
  }

  return (
    <Kartu
      judul="Kamera"
      ikon="kamera"
      kode="F125/F126"
      ket="Dudukan yang belum diaktifkan bukan kamera rusak."
      anak={
        <div className="grid-2">
          {t.unit.kamera.map((k) => {
            const terhubung = k.terhubungSistem;
            return (
              <div key={k.id} className="kartu kamera-ubin" style={{ boxShadow: 'none' }}>
                <div className="kamera-ubin-kepala">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600 }}>
                    <Ikon nama="kamera" ukuran={14} />
                    Kamera {k.jenis === 'luar' ? 'luar' : 'dalam'}
                  </span>
                  <Pil nada={terhubung ? 'aman' : 'waspada'} titik>
                    {terhubung ? 'terhubung' : 'belum terhubung'}
                  </Pil>
                </div>

                {terhubung && pagar.diizinkan ? (
                  <FeedKamera kamera={k} geo={t.geometri} unit={t.unit} />
                ) : terhubung ? (
                  <div className="kamera-kosong">
                    <Ikon nama="mataTutup" ukuran={22} />
                    <b>Tayangan tidak ditampilkan</b>
                    <span>{pagar.alasan}</span>
                  </div>
                ) : (
                  <div className="kamera-kosong">
                    <Ikon nama="mataTutup" ukuran={22} />
                    <b>Tidak ada tayangan</b>
                    <span>
                      Dudukan sudah terpasang pengembang, tapi belum didaftarkan ke
                      sistem. Bukan rusak — tinggal diaktifkan.
                    </span>
                    <button
                      className="btn-kecil"
                      onClick={() => ui.beriToast(t.toggleKoneksiKamera(k.id).alasan)}
                    >
                      Hubungkan sekarang
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      }
    />
  );
}

/* ------------------------------------------------------------------ bantu */

function namaAlat(pemakaian: readonly RingkasPerangkat[], id: string): string {
  return pemakaian.find((r) => r.perangkat.id === id)?.perangkat.nama ?? id;
}

/**
 * Nilai metrik terakhir dari perangkat mana pun di unit ini.
 *
 * Mengembalikan `null` — bukan 0 — kalau tidak ada perangkat yang
 * melaporkannya. Nol berarti "terukur nol"; tidak ada sensor berarti kita
 * tidak tahu, dan dua hal itu tidak boleh terlihat sama di layar (F103).
 */
function bacaMetrik(bacaan: Record<string, BacaanMetrik[]>, metrik: string): number | null {
  for (const daftar of Object.values(bacaan)) {
    const b = daftar.find((x) => x.metrik === metrik);
    if (b) return b.nilai;
  }
  return null;
}
