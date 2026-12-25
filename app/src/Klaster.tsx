/**
 * F092 - Dashboard Kesehatan Cluster & F091 Portofolio Multi-Cluster BTN.
 *
 * Ini slide penutup demo: zoom keluar dari satu dapur ke 500-700 unit.
 * *Ini yang dibeli BTN. Bukan satu rumah, tapi kesehatan seluruh agunan.*
 *
 * Aturan 1: unit diwarnai TEMUAN TERBURUKNYA, bukan rata-ratanya. Satu temuan
 * kritis membuat unit merah walau 9 metrik lain bagus.
 * Aturan 2: klik unit = masuk ke twin unit itu. Satu klik, bukan dua.
 * Aturan 3: daftar prioritas maksimal 12 baris.
 * Aturan 4: setiap baris menyebut penyebabnya, bukan hanya skor.
 * Aturan 5: kelengkapan data tampil di setiap tingkat.
 * F091: Isolasi multi-tenant pengembang dan agregasi multi-cluster Bank BTN.
 */
import { useMemo, useState } from 'react';
import {
  agregasiPortofolioBank, filterClusterAksesPeran, hierarkiCluster,
  indeksKelayakhunian, instansiasiUnit,
  type AgregatTingkat, type InfoCluster, type TingkatTerburuk,
} from '@sigap/shared';
import {
  NAMA_CLUSTER, NAMA_CLUSTER_B, KOTA_B, DEVELOPER_B,
  spesifikasiClusterB, TIPE36_V1,
} from '@sigap/fixtures';
import { useTwin } from './store.ts';
import { keRute } from './rute.ts';
import { PetaKompleks } from './PetaKompleks.tsx';

/** Warna per temuan terburuk. Konsisten dengan layer keselamatan di twin. */
export const WARNA_TINGKAT: Readonly<Record<TingkatTerburuk, string>> = {
  kritis: '#d1232a',
  mayor: '#e8641c',
  minor: '#e3a008',
  aman: '#3f8f5a',
};

type FilterTingkat = TingkatTerburuk | 'semua';

/**
 * Dipakai oleh DUA halaman:
 *   mode "kompleks" -> grid unit + peta kavling (pengelola / pengembang)
 *   mode "bank"     -> agregasi portofolio agunan (BTN)
 * Dulu ketiganya berdesakan sebagai tab di satu overlay layar penuh.
 */
export function DashboardKlaster({ mode = 'kompleks' }: { mode?: 'kompleks' | 'bank' }) {
  const hierarki = useTwin((s) => s.hierarki);
  const muatUnit = useTwin((s) => s.muatUnit);
  const peran = useTwin((s) => s.peran);

  const [filterTingkat, setFilterTingkat] = useState<FilterTingkat>('semua');
  const [filterBlok, setFilterBlok] = useState<string>('semua');
  const [tampilan, setTampilan] = useState<'grid' | 'peta' | 'bank'>(
    mode === 'bank' ? 'bank' : 'grid',
  );
  const [clusterAktifId, setClusterAktifId] = useState<string>('CLS-01');

  // Cluster B fixture data (200 units di Karawang)
  const hasilClusterB = useMemo(() => {
    const specs = spesifikasiClusterB();
    return specs.map((s) => {
      const u = instansiasiUnit(TIPE36_V1, s).unit;
      return indeksKelayakhunian(u);
    });
  }, []);

  const hierarkiB = useMemo(() => {
    return hierarkiCluster('CLS-02', hasilClusterB, (id) => id.split('-')[2]?.charAt(0) ?? 'A');
  }, [hasilClusterB]);

  const clusterA: InfoCluster = useMemo(() => ({
    clusterId: 'CLS-01',
    nama: NAMA_CLUSTER,
    kota: 'Bekasi',
    developerId: 'dev-perkasa',
    hasilUnit: hierarki?.unit ?? [],
  }), [hierarki]);

  const clusterB: InfoCluster = useMemo(() => ({
    clusterId: 'CLS-02',
    nama: NAMA_CLUSTER_B,
    kota: KOTA_B,
    developerId: DEVELOPER_B,
    hasilUnit: hasilClusterB,
  }), [hasilClusterB]);

  const semuaCluster = useMemo(() => [clusterA, clusterB], [clusterA, clusterB]);

  // F091 aturan 4: Developer hanya melihat clusternya sendiri (dev-perkasa), Bank melihat semua
  const klasterTersedia = useMemo(() => {
    return filterClusterAksesPeran(semuaCluster, peran, 'dev-perkasa');
  }, [semuaCluster, peran]);

  const portofolioBank = useMemo(() => {
    return agregasiPortofolioBank(semuaCluster, 168_000_000);
  }, [semuaCluster]);

  const hierarkiAktif = clusterAktifId === 'CLS-02' ? hierarkiB : (hierarki ?? hierarkiB);
  const unit = useMemo(() => hierarkiAktif?.unit ?? [], [hierarkiAktif]);

  const tampil = useMemo(() => unit.filter((u) =>
    (filterTingkat === 'semua' || u.tingkatTerburuk === filterTingkat) &&
    (filterBlok === 'semua' || u.unitId.split('-')[2]?.charAt(0) === filterBlok)),
    [unit, filterTingkat, filterBlok]);

  if (!hierarkiAktif) return null;
  const c = hierarkiAktif.cluster;

  // Aturan 2: satu klik dari peta portofolio langsung mendarat di twin unit.
  const buka = (unitId: string) => { muatUnit(unitId); keRute('twin', { unit: unitId }); };

  return (
    <div className="klaster">
      <header>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            <h2>
              {tampilan === 'bank'
                ? 'Portofolio Agunan Bank BTN (Nasional)'
                : `${c.id} - ${clusterAktifId === 'CLS-02' ? NAMA_CLUSTER_B : NAMA_CLUSTER}`}
            </h2>
            {klasterTersedia.length > 1 ? (
              <select
                value={clusterAktifId}
                onChange={(e) => {
                  setClusterAktifId(e.target.value);
                  if (tampilan === 'bank') setTampilan('grid');
                }}
                style={{
                  background: 'var(--kartu)',
                  color: 'var(--info)',
                  padding: '0.25rem 0.5rem',
                  borderRadius: '4px',
                  border: '1px solid var(--garis)',
                  fontSize: '0.85rem',
                  fontWeight: 'bold',
                }}
              >
                {klasterTersedia.map((k) => (
                  <option key={k.clusterId} value={k.clusterId}>
                    {k.clusterId}: {k.nama} ({k.kota} · {k.hasilUnit.length} unit)
                  </option>
                ))}
              </select>
            ) : peran === 'developer' ? (
              <span style={{ background: 'var(--navy-soft)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--navy)' }}>
                Pengembang: PT Perkasa Mandiri (Akses Terisolasi F091)
              </span>
            ) : null}
          </div>
          {tampilan === 'bank' ? (
            <p>
              Agregasi {portofolioBank.totalCluster} cluster · Total {portofolioBank.totalUnit} unit agunan ·
              Eksposur KPR <b>Rp {(portofolioBank.totalEksposurKprRp / 1e9).toFixed(1)} Miliar</b> ·{' '}
              <span style={{ color: 'var(--bahaya)' }}><b>{portofolioBank.bank.perTingkatTerburuk.kritis} unit kritis</b> ({portofolioBank.proporsiAgunanBermasalahPersen}%)</span>
            </p>
          ) : (
            <>
              <p>
                {c.jumlahUnit} unit · median indeks <b>{c.distribusi.median}</b> ·
                terburuk <b>{c.distribusi.terburuk}</b> ·{' '}
                {c.perTingkatTerburuk.kritis + c.perTingkatTerburuk.mayor} unit perlu ditangani
              </p>
              <p className="jujur">
                Kelengkapan data rata-rata {c.kelengkapanRataPersen}% ·{' '}
                {c.unitBelumSebanding} unit indeksnya masih <b>sementara</b> karena
                belum ada sensor terpasang
              </p>
            </>
          )}
        </div>
        {mode === 'kompleks' && (
          <div className="klaster-tab segmen">
            <button className={tampilan === 'grid' ? 'aktif' : ''} onClick={() => setTampilan('grid')}>
              Grid unit
            </button>
            <button className={tampilan === 'peta' ? 'aktif' : ''} onClick={() => setTampilan('peta')}>
              Peta kavling
            </button>
          </div>
        )}
      </header>

      <div className="klaster-isi">
        {tampilan === 'bank' ? (
          <section className="klaster-bank-portofolio" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ background: 'var(--kartu-3)', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid var(--info)' }}>
                <small style={{ color: 'var(--tinta-3)' }}>TOTAL AGUNAN KPR</small>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--tinta)' }}>{portofolioBank.totalUnit} Unit</div>
                <small style={{ color: 'var(--tinta-3)' }}>2 Kompleks Perumahan</small>
              </div>
              <div style={{ background: 'var(--kartu-3)', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid var(--aman)' }}>
                <small style={{ color: 'var(--tinta-3)' }}>TOTAL EKSPOSUR KPR</small>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--tinta)' }}>
                  Rp {(portofolioBank.totalEksposurKprRp / 1e9).toFixed(1)} Miliar
                </div>
                <small style={{ color: 'var(--tinta-3)' }}>Rata-rata Rp 168 jt / unit</small>
              </div>
              <div style={{ background: 'var(--kartu-3)', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid var(--bahaya)' }}>
                <small style={{ color: 'var(--tinta-3)' }}>AGUNAN KRITIS (RISIKO NPL)</small>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--bahaya)' }}>
                  {portofolioBank.bank.perTingkatTerburuk.kritis} Unit ({portofolioBank.proporsiAgunanBermasalahPersen}%)
                </div>
                <small style={{ color: 'var(--tinta-3)' }}>Eksposur: Rp {(portofolioBank.eksposurBermasalahRp / 1e6).toLocaleString('id-ID')} Juta</small>
              </div>
              <div style={{ background: 'var(--kartu-3)', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid var(--waspada)' }}>
                <small style={{ color: 'var(--tinta-3)' }}>AGUNAN PERLU PERBAIKAN</small>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--waspada)' }}>
                  {portofolioBank.bank.perTingkatTerburuk.mayor} Unit Mayor
                </div>
                <small style={{ color: 'var(--tinta-3)' }}>Kelayakan Hunian Menurun</small>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ color: 'var(--tinta)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>Sebaran Portofolio per Pengembang (Developer)</h3>
              <table className="prioritas" style={{ width: '100%', background: 'var(--kartu)', borderRadius: '6px' }}>
                <thead>
                  <tr style={{ color: 'var(--tinta-3)', textAlign: 'left', borderBottom: '1px solid var(--garis)' }}>
                    <th style={{ padding: '0.6rem 0.5rem' }}>Nama Cluster</th>
                    <th>Kota</th>
                    <th>Pengembang</th>
                    <th>Unit</th>
                    <th>Median Indeks</th>
                    <th>Agunan Kritis</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {portofolioBank.cluster.map((item) => (
                    <tr key={item.clusterId} style={{ borderBottom: '1px solid var(--kartu-3)' }}>
                      <td style={{ padding: '0.6rem 0.5rem', fontWeight: 'bold', color: 'var(--tinta)' }}>{item.nama}</td>
                      <td>{item.kota}</td>
                      <td><code style={{ color: 'var(--info)' }}>{item.developerId}</code></td>
                      <td>{item.jumlahUnit}</td>
                      <td><b>{item.agregat.distribusi.median}</b></td>
                      <td>
                        <span style={{ color: item.agregat.perTingkatTerburuk.kritis > 0 ? 'var(--bahaya)' : 'var(--aman)', fontWeight: 'bold' }}>
                          {item.agregat.perTingkatTerburuk.kritis} unit ({item.agregat.perTingkatTerburuk.kritis > 0 ? 'Bermasalah' : 'Aman'})
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => { setClusterAktifId(item.clusterId); setTampilan('grid'); }}
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem', cursor: 'pointer', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: '4px' }}
                        >
                          Buka Cluster
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <DistribusiBar c={portofolioBank.bank} />
          </section>
        ) : tampilan === 'peta' ? (
          <section className="klaster-peta">
            <PetaKompleks buka={buka} />
          </section>
        ) : (
          <section className="klaster-peta">
            <div className="klaster-filter">
              <label>
                Temuan
                <select
                  value={filterTingkat}
                  onChange={(e) => setFilterTingkat(e.target.value as FilterTingkat)}
                >
                  <option value="semua">semua ({unit.length})</option>
                  {(['kritis', 'mayor', 'minor', 'aman'] as TingkatTerburuk[]).map((t) => (
                    <option key={t} value={t}>{t} ({c.perTingkatTerburuk[t]})</option>
                  ))}
                </select>
              </label>
              <label>
                Blok
                <select value={filterBlok} onChange={(e) => setFilterBlok(e.target.value)}>
                  <option value="semua">semua</option>
                  {hierarkiAktif.blok.map((b) => (
                    <option key={b.id} value={b.id}>{b.id} ({b.jumlahUnit})</option>
                  ))}
                </select>
              </label>
              <span className="klaster-hitung">{tampil.length} unit tampil</span>
            </div>

            {/* Petak unit (500 unit CLS-01 atau 200 unit CLS-02) */}
            <div className="klaster-grid">
              {tampil.map((u) => (
                <button
                  key={u.unitId}
                  style={{ background: WARNA_TINGKAT[u.tingkatTerburuk] }}
                  className={u.layakDibandingkan ? '' : 'sementara'}
                  title={`${u.unitId} — indeks ${u.indeks} (kelengkapan ${u.kelengkapanPersen}%)\n${u.penyebabUtama[0] ?? 'tanpa temuan'}`}
                  onClick={() => buka(u.unitId)}
                />
              ))}
            </div>

            <DistribusiBar c={c} />
          </section>
        )}

        {tampilan !== 'bank' && (
          <aside className="klaster-samping">
            {/* Temuan sistemik DULU: ini yang mengubah 496 baris identik jadi
                satu keputusan tingkat pengembang. */}
            <div className="blok">
              <span>Temuan sistemik — alamatnya pengembang</span>
              {c.temuanSistemik.length === 0 && (
                <p className="catatan">Tidak ada temuan yang berulang di lebih dari separuh cluster.</p>
              )}
              {c.temuanSistemik.map((t) => (
                <p key={t.sebab} className="sistemik">
                  <b>{Math.round(t.proporsi * 100)}%</b> ({t.jumlahUnit} unit) {t.sebab}
                </p>
              ))}
              {c.temuanSistemik.length > 0 && (
                <p className="catatan">
                  Temuan yang ada di hampir semua unit bukan daftar kunjungan tukang.
                  Itu cacat standar tata letak, dan perbaikannya satu keputusan
                  desain untuk seluruh cluster berikutnya.
                </p>
              )}
            </div>

            <div className="blok">
              <span>{hierarkiAktif.prioritas.length} unit prioritas — alamatnya tukang</span>
              <table className="prioritas">
                <tbody>
                  {hierarkiAktif.prioritas.map((p) => (
                    <tr key={p.unitId} onClick={() => buka(p.unitId)}>
                      <td className="unit">{p.unitId.replace(/BTN-CLS0\d-/, '')}</td>
                      <td className="indeks">
                        <b style={{ color: WARNA_TINGKAT[p.tingkatTerburuk] }}>{p.indeks}</b>
                      </td>
                      <td className="sebab">{p.sebabPembeda}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="catatan">
                Maksimal 12 baris. Daftar yang tidak bisa dikerjakan minggu ini
                bukan daftar prioritas, itu laporan.
              </p>
            </div>

            <div className="blok">
              <span>Per blok</span>
              <table className="prioritas">
                <tbody>
                  {hierarkiAktif.blok.map((b) => (
                    <tr key={b.id}>
                      <td className="unit">Blok {b.id}</td>
                      <td className="indeks">{b.distribusi.median}</td>
                      <td className="sebab">
                        {b.perTingkatTerburuk.kritis + b.perTingkatTerburuk.mayor} perlu ditangani
                        · terburuk {b.distribusi.terburuk}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

/**
 * F091 aturan 2: distribusi, bukan hanya rata-rata.
 */
function DistribusiBar({ c }: { c: AgregatTingkat }) {
  const maks = Math.max(1, ...c.distribusi.pita.map((p) => p.jumlah));
  return (
    <div className="distribusi">
      <span>
        Sebaran indeks · p10 {c.distribusi.p10} · median {c.distribusi.median} ·
        p90 {c.distribusi.p90}
      </span>
      <div className="distribusi-bar">
        {c.distribusi.pita.map((p) => (
          <div key={p.dari} title={`indeks ${p.dari}-${p.sampai}: ${p.jumlah} unit`}>
            <div style={{ height: `${(p.jumlah / maks) * 100}%` }} />
            <small>{p.dari}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
