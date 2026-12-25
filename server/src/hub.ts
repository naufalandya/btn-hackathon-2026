/**
 * Perakitan: bus, registry, dan node. Satu tempat yang menyatukan F004, F005,
 * F006, F008, dan F114.
 *
 * Node fisik (ESP32) nanti masuk lewat transport WS atau MQTT dan memanggil
 * METODE REGISTRY YANG SAMA dengan node simulasi. Tidak ada jalur khusus.
 */
import {
  buatCmdId, generateGeometri, hierarkiCluster, indeksKelayakhunian, instansiasiUnit,
  inisialisasiArsip, catatPerubahan, saringArsipPeran, cetakLembarSkemaTukang,
  type AksiAktuator, type BuktiBeban, type HasilIndeks, type HierarkiCluster,
  type Metrik, type PesanAck, type PesanHeartbeat, type PesanRegister,
  type PesanTelemetri, type UnitRumah, type ModeRumah, type HasilEvaluasiIntrusi,
  type ArsipRumah, type InputCatatPerubahan, type VersiAsBuilt, type Peran,
} from '@sigap/shared';
import { NAMA_CLUSTER, spesifikasiCluster, TIPE36_V1 } from '@sigap/fixtures';
import { EventBus } from './bus.ts';
import { Registry, type Perangkat, type StatusPerangkat } from './registry.ts';
import { NodeSimulasi, type OpsiKegagalan } from './node-simulasi.ts';
import { MesinDeteksi, type PerintahMitigasi, type TingkatBahaya } from './deteksi.ts';
import { MesinSkenario } from './mesin-skenario.ts';
import { MesinListrik, type DiagnosaSegmen } from './listrik.ts';
import { MesinTermal, type RingkasanTermal } from './termal.ts';
import { isiRiwayatSimulasi, JamDemo } from './waktu.ts';
import { MesinBeban, type StatusBeban } from './beban.ts';
import { MesinKeamanan } from './keamanan.ts';
import { MesinHunian, type RingkasanHunian } from './hunian.ts';

export interface RingkasanPerangkat {
  deviceId: string;
  unitId: string;
  slotId: string;
  sumber: 'fisik' | 'simulasi';
  status: StatusPerangkat;
  drift: string[];
  desired: Record<string, number | string>;
  reported: Record<string, number | string>;
}

export class Hub {
  readonly bus = new EventBus();
  readonly registry: Registry;
  readonly deteksi: MesinDeteksi;
  readonly listrik: MesinListrik;
  readonly termal: MesinTermal;
  readonly beban: MesinBeban;
  readonly keamanan: MesinKeamanan;
  /** F113: jam demo. Faktor 1 berarti waktu nyata. */
  readonly jam = new JamDemo();
  /**
   * Simulator kebiasaan penghuni. Ia tidak menulis apa pun ke hilir; yang
   * dilakukannya hanya menyuntik node simulasi, persis seperti mesin skenario.
   */
  readonly hunian = new MesinHunian();
  readonly skenario: MesinSkenario;
  private unitPerId = new Map<string, UnitRumah>();
  private arsipPerId = new Map<string, ArsipRumah>();
  private node = new Map<string, NodeSimulasi>();
  private dikirimTs = new Map<string, number>();
  private mitigasiTerakhir: PerintahMitigasi[] = [];

  constructor(unitIdAktif: readonly string[]) {
    const spesifikasi = spesifikasiCluster();
    for (const id of unitIdAktif) {
      const spec = spesifikasi.find((s) => s.unitId === id);
      if (!spec) continue;
      const unit = instansiasiUnit(TIPE36_V1, spec).unit;
      this.unitPerId.set(id, unit);
      this.arsipPerId.set(id, inisialisasiArsip(unit));
    }
    this.registry = new Registry(this.bus, this.unitPerId);
    this.listrik = new MesinListrik(this.bus);
    this.listrik.mulai();
    this.termal = new MesinTermal(this.bus);
    this.termal.mulai();
    this.beban = new MesinBeban(this.bus);
    this.beban.mulai();
    // Batas arus diturunkan dari daya terpasang panel, bukan di-hardcode:
    // rumah 1300 VA dan 2200 VA punya ambang 80% yang berbeda.
    for (const [id, unit] of this.unitPerId) {
      const slot = unit.slotPerangkat.find((x) => x.kapabilitas.includes('listrik'));
      if (slot && unit.panel) {
        this.beban.daftarkanBatas(`sim-${id}-${slot.slotId}`, unit.panel.dayaTerpasangVA);
        this.listrik.daftarkanBatas(`sim-${id}-${slot.slotId}`, unit.panel.dayaTerpasangVA);
      }
    }
    this.skenario = new MesinSkenario(this, this.bus);
    this.deteksi = new MesinDeteksi(this.bus, {
      ruanganPerDevice: this.petaRuanganPerDevice(),
      relayPerRuangan: this.petaRelayPerRuangan(),
      deviceIdPenerangan: new Set(),
      kirimMitigasi: (p) => this.jalankanMitigasi(p),
    });
    this.deteksi.mulai();
    this.keamanan = new MesinKeamanan(this.bus, {
      ruanganPerDevice: this.petaRuanganPerDevice(),
      slotPerDevice: this.petaSlotPerDevice(),
    });
    this.keamanan.mulai();

    // Riwayat kebiasaan dibangkitkan sekali di awal: dasbor rumah harus bisa
    // menjawab "kapan terakhir air dipakai" pada detik pertama dibuka, bukan
    // setelah menunggu tiga hari telemetri terkumpul.
    for (const id of this.unitPerId.keys()) this.hunian.siapkan(id);
  }

  /** Slot perangkat memberi tahu ruangan setiap perangkat. */
  private petaRuanganPerDevice(): Map<string, string> {
    const peta = new Map<string, string>();
    for (const [unitId, unit] of this.unitPerId) {
      for (const slot of unit.slotPerangkat) {
        peta.set(`sim-${unitId}-${slot.slotId}`, slot.ruangan);
      }
    }
    return peta;
  }

  private petaSlotPerDevice(): Map<string, string> {
    const peta = new Map<string, string>();
    for (const [unitId, unit] of this.unitPerId) {
      for (const slot of unit.slotPerangkat) {
        peta.set(`sim-${unitId}-${slot.slotId}`, slot.slotId);
      }
    }
    return peta;
  }

  /**
   * Ruangan -> perangkat yang bisa memutus sirkuit ruangan itu.
   *
   * F027 dan F036 aturan 2 ditegakkan SECARA STRUKTURAL: sirkuit penerangan
   * tidak pernah masuk peta ini, jadi tidak ada jalur kode yang bisa
   * memutusnya secara otomatis. Lebih kuat daripada pemeriksaan if.
   */
  private petaRelayPerRuangan(): Map<string, string> {
    const peta = new Map<string, string>();
    for (const [unitId, unit] of this.unitPerId) {
      const slotRelay = unit.slotPerangkat.find((s) => s.kapabilitas.includes('aktuator_relay'));
      if (!slotRelay) continue;
      const deviceRelay = `sim-${unitId}-${slotRelay.slotId}`;
      for (const c of unit.sirkuitListrik) {
        if (c.penerangan) continue; // tidak pernah masuk peta
        for (const tb of c.titikBeban) peta.set(tb.ruangan, deviceRelay);
      }
    }
    return peta;
  }

  private jalankanMitigasi(p: PerintahMitigasi): void {
    this.mitigasiTerakhir.push(p);
    this.skenario.catatMitigasi(p.aksi, p.nilai);
    this.kirimPerintah(p.deviceId, p.aksi, p.nilai, 10);
    this.bus.terbitkan({
      ts: Date.now(), unitId: this.registry.ambil(p.deviceId)?.unitId ?? '',
      deviceId: p.deviceId, sumber: this.registry.ambil(p.deviceId)?.sumber ?? 'simulasi',
      jenis: 'state_change',
      data: { peristiwa: 'mitigasi_otomatis', aksi: p.aksi, nilai: p.nilai, alasan: p.alasan },
    });
  }

  mitigasiTercatat(): PerintahMitigasi[] { return [...this.mitigasiTerakhir]; }

  unit(unitId: string): UnitRumah | undefined { return this.unitPerId.get(unitId); }
  geometri(unitId: string) {
    const u = this.unitPerId.get(unitId);
    return u ? generateGeometri(u) : null;
  }

  /** Jembatan yang dipakai node simulasi. Identik dengan jalur perangkat fisik. */
  private jembatan = {
    register: (p: PesanRegister) => {
      const h = this.registry.daftar(p);
      if (!h.ok) console.warn(`[hub] register ditolak: ${h.alasan}`);
    },
    telemetri: (deviceId: string, t: PesanTelemetri) => {
      const h = this.registry.telemetri(deviceId, t);
      if (!h.ok) console.warn(`[hub] telemetri ditolak: ${h.alasan}`);
    },
    ack: (deviceId: string, a: PesanAck) => {
      const h = this.registry.ack(deviceId, a);
      if (!h.ok) console.warn(`[hub] ack ditolak: ${h.alasan}`);
    },
    heartbeat: (deviceId: string, hb: PesanHeartbeat) => this.registry.heartbeat(deviceId, hb),
  };

  /** Mengisi semua slot unit dengan node simulasi. */
  isiSlotDenganSimulasi(unitId: string, kegagalan: Record<string, OpsiKegagalan> = {}): NodeSimulasi[] {
    const unit = this.unitPerId.get(unitId);
    if (!unit) return [];
    const dibuat: NodeSimulasi[] = [];
    for (const slot of unit.slotPerangkat) {
      const deviceId = `sim-${unitId}-${slot.slotId}`;
      const n = new NodeSimulasi(
        { deviceId, unitId, slotId: slot.slotId, kapabilitasSlot: slot.kapabilitas },
        this.jembatan,
        kegagalan[slot.slotId] ?? {},
      );
      n.daftar();
      this.node.set(deviceId, n);
      dibuat.push(n);
    }
    return dibuat;
  }

  nodeSimulasi(deviceId: string): NodeSimulasi | undefined { return this.node.get(deviceId); }

  /**
   * Satu putaran. Urutannya penting: skenario menyuntik dulu, lalu node
   * mengirim telemetri lewat jalur biasa, lalu mesin deteksi menaikkan eskalasi.
   */
  tick(sekarang = Date.now()): void {
    // Rutinitas harian ditulis ke kanal DASAR node, skenario ke kanal
    // suntikan. Kanal suntikan selalu menang, jadi urutan pemanggilan di sini
    // tidak bisa membuat kebocoran gas tertimpa jadwal setrika.
    this.suntikHunian(sekarang);
    for (const unitId of this.unitPerId.keys()) this.skenario.tick(unitId, sekarang);
    for (const n of this.node.values()) { n.tick(sekarang); n.heartbeat(sekarang); }
    this.registry.periksaKedaluwarsa(sekarang);
    this.deteksi.tick(sekarang);
    this.keamanan.tick(sekarang);
  }

  /**
   * Menyuntikkan nilai kebiasaan ke node simulasi.
   *
   * Hanya mengisi metrik yang memang punya sumber di mesin hunian; metrik
   * lain tetap memakai derau bawaan node. Ditulis ke kanal `suntikDasar`
   * yang berprioritas lebih rendah daripada suntikan skenario.
   */
  private suntikHunian(sekarang: number): void {
    for (const [unitId, unit] of this.unitPerId) {
      for (const slot of unit.slotPerangkat) {
        const node = this.node.get(`sim-${unitId}-${slot.slotId}`);
        if (!node) continue;
        const nilai = this.hunian.suntikanUntuk(unitId, slot.slotId, sekarang);
        for (const [metrik, n] of Object.entries(nilai)) {
          node.suntikDasar(metrik as Metrik, n as number);
        }
      }
    }
  }

  /** Dasbor kondisi rumah: pemakaian listrik, air, dan alat per unit. */
  ringkasanHunian(unitId: string, sekarang = Date.now()): RingkasanHunian {
    return this.hunian.ringkasan(unitId, sekarang);
  }

  /** F044: mode rumah aktif (di_rumah, pergi, tidur, liburan, renovasi). */
  modeRumah(unitId: string): ModeRumah {
    return this.keamanan.mode(unitId);
  }

  /** F044: ganti mode rumah secara manual atau otomatis. */
  setModeRumah(
    unitId: string,
    mode: ModeRumah,
    alasan?: string,
    pemicu: 'manual' | 'otomatis' = 'manual',
  ): void {
    this.keamanan.setMode(unitId, mode, alasan, pemicu);
  }

  /** F041: status evaluasi deteksi intrusi saat ini. */
  statusIntrusi(unitId: string): HasilEvaluasiIntrusi {
    return this.keamanan.status(unitId);
  }

  /**
   * F026: laporan titik beban mana yang terganggu.
   *
   * Rumah subsidi tidak punya sensor per titik beban, jadi bukti ini datang
   * dari penghuni. Selama demo, penghuninya adalah skenario -- karena itu
   * `asal: 'simulasi'` dan di UI tetap biru (F026 aturan 5).
   */
  laporanBeban(_unitId: string): BuktiBeban[] {
    // Mesin skenario menjalankan satu skenario sekaligus, jadi unitId belum
    // dipakai di sini. Tetap diminta supaya pemanggil tidak perlu berubah
    // ketika laporan penghuni nanti datang per unit lewat UI.
    const g = this.skenario.skenarioAktif()?.gangguanSegmen;
    if (!g) return [];
    return [
      ...g.bebanTerganggu.map((id): BuktiBeban => ({
        titikBebanId: id, status: 'terganggu', asal: 'simulasi',
      })),
      ...g.bebanNormal.map((id): BuktiBeban => ({
        titikBebanId: id, status: 'normal', asal: 'simulasi',
      })),
    ];
  }

  /** F026: pola dari panel + laporan beban + as-built -> segmen tersangka. */
  diagnosaSegmen(unitId: string): DiagnosaSegmen | null {
    const unit = this.unitPerId.get(unitId);
    if (!unit) return null;
    return this.listrik.diagnosa(unit, this.laporanBeban(unitId));
  }

  /**
   * F113: mengisi riwayat sintetis 24 jam untuk node simulasi.
   *
   * Dipakai supaya `jam_di_atas_30` dan indeks kelayakhunian bisa
   * diperagakan dalam satu klik, bukan setelah menunggu sehari. Perangkat
   * fisik DITOLAK di dalam `isiRiwayatSimulasi` -- aturan 1.
   */
  isiRiwayat(unitId: string, jam = 24, sampaiTs = Date.now()): { ok: boolean; sampel: number; alasan: string } {
    const unit = this.unitPerId.get(unitId);
    if (!unit) return { ok: false, sampel: 0, alasan: `Unit ${unitId} tidak dikenal.` };

    let total = 0;
    for (const slot of unit.slotPerangkat) {
      // Slot suhu untuk F051, slot listrik untuk baseline F024. Slot lain
      // tidak punya metrik yang dibangkitkan, jadi dilewati.
      const relevan = slot.kapabilitas.includes('suhu') || slot.kapabilitas.includes('listrik');
      if (!relevan) continue;
      const deviceId = `sim-${unitId}-${slot.slotId}`;
      const p = this.registry.ambil(deviceId);
      const h = isiRiwayatSimulasi(this.bus, {
        unitId, deviceId, jam, intervalDetik: 600, sampaiTs,
        sumberPerangkat: p?.sumber ?? 'simulasi',
      });
      if (!h.ok) return { ok: false, sampel: 0, alasan: h.alasan };
      total += h.jumlahSampel;
    }
    return { ok: true, sampel: total, alasan: '' };
  }

  /** F023 + F024: beban nominal per sirkuit, beban terukur, dan baseline. */
  statusBeban(unitId: string): StatusBeban | null {
    const unit = this.unitPerId.get(unitId);
    return unit ? this.beban.status(unit) : null;
  }

  /** Status bahaya per ruangan, untuk layer keselamatan di twin (F014). */
  statusKeselamatan(unitId: string): Map<string, TingkatBahaya> {
    return this.deteksi.statusRuangan(unitId);
  }

  /**
   * F051: ruangan -> perangkat yang MENGUKUR suhu di ruangan itu.
   *
   * Hanya slot yang benar-benar punya kapabilitas `suhu` yang masuk. Ruangan
   * yang tidak ada di sini akan diestimasi dan ditandai (F051 aturan 4);
   * memasukkan slot tanpa sensor suhu akan membuat estimasi dilaporkan
   * sebagai pengukuran.
   */
  private sensorSuhuPerRuangan(unitId: string): Map<string, string> {
    const peta = new Map<string, string>();
    const unit = this.unitPerId.get(unitId);
    for (const slot of unit?.slotPerangkat ?? []) {
      if (!slot.kapabilitas.includes('suhu')) continue;
      if (peta.has(slot.ruangan)) continue; // satu ruangan satu acuan
      peta.set(slot.ruangan, `sim-${unitId}-${slot.slotId}`);
    }
    return peta;
  }

  /** F051: status termal per ruangan + agregat kelayakhunian unit. */
  ringkasanTermal(unitId: string): RingkasanTermal | null {
    const unit = this.unitPerId.get(unitId);
    if (!unit) return null;
    return this.termal.ringkasan(unit, this.sensorSuhuPerRuangan(unitId));
  }

  /** Ruangan tempat satu perangkat berada. Dipakai alat F103 dan narasi. */
  ruanganPerangkat(deviceId: string): string | null {
    return this.petaRuanganPerDevice().get(deviceId) ?? null;
  }

  /**
   * F091 + F092: hierarki portofolio 500 unit.
   *
   * DIMEMOIZASI dengan sengaja. Menghitung 500 indeks butuh ~50 ms, dan UI
   * memanggilnya setiap putaran telemetri (2 detik). Tanpa memo, dashboard
   * membakar CPU terus-menerus untuk angka yang hanya berubah ketika as-built
   * berubah -- dan as-built tidak berubah di tengah demo.
   *
   * Unit yang sedang dibuka di twin dihitung ulang setiap kali, karena unit
   * itulah yang punya telemetri hidup: kelengkapannya naik saat sensor
   * melapor, dan indeksnya ikut bergerak.
   */
  private memoIndeks: HasilIndeks[] | null = null;

  private indeksSemuaUnit(): HasilIndeks[] {
    if (!this.memoIndeks) {
      this.memoIndeks = spesifikasiCluster().map(
        (spec) => indeksKelayakhunian(instansiasiUnit(TIPE36_V1, spec).unit));
    }
    return this.memoIndeks.map((h) => {
      const unit = this.unitPerId.get(h.unitId);
      if (!unit) return h;
      const termal = this.ringkasanTermal(h.unitId)?.agregat;
      const r = this.ringkasan(h.unitId);
      return indeksKelayakhunian(unit, {
        ...(termal ? { termal } : {}),
        perangkat: { total: r.length, sehat: r.filter((x) => x.status === 'daring').length },
      });
    });
  }

  /** F052: indeks satu unit, dari data hidupnya bila unit itu aktif. */
  indeksUnit(unitId: string): HasilIndeks | null {
    return this.indeksSemuaUnit().find((h) => h.unitId === unitId) ?? null;
  }

  /**
   * F091 aturan 1: agregasi berjalan ke atas otomatis.
   *
   * Blok diturunkan dari unitId (`BTN-CLS01-A014` -> blok `A`), bukan
   * disimpan terpisah. Satu sumber kebenaran, dan tidak ada peluang blok dan
   * unitId jadi tidak sinkron.
   */
  hierarki(): HierarkiCluster {
    return hierarkiCluster(
      NAMA_CLUSTER,
      this.indeksSemuaUnit(),
      (unitId) => unitId.split('-')[2]?.charAt(0) ?? '?',
    );
  }

  /**
   * F009 aturan 1 dan F103 alat `baca_portofolio`: AGREGAT SAJA.
   *
   * Tidak ada satu pun field di sini yang bisa dipakai menelusuri perilaku
   * satu penghuni. Yang keluar adalah distribusi, kelengkapan, dan temuan
   * sistemik -- developer dan bank mendapat angka yang berguna tanpa pernah
   * menyentuh data rumah siapa pun.
   */
  agregatPortofolio() {
    const h = this.hierarki();
    return {
      clusterId: h.cluster.id,
      jumlahUnit: h.cluster.jumlahUnit,
      distribusiIndeks: h.cluster.distribusi,
      kelengkapanRataPersen: h.cluster.kelengkapanRataPersen,
      unitBelumSebanding: h.cluster.unitBelumSebanding,
      perTingkatTerburuk: h.cluster.perTingkatTerburuk,
      temuanSistemik: h.cluster.temuanSistemik,
      jumlahPrioritas: h.prioritas.length,
      catatan:
        'Agregat dari as-built 500 unit dan telemetri unit aktif. Tidak memuat '
        + 'data perilaku penghuni mana pun (F009 aturan 1).',
    };
  }

  /**
   * Mengirim perintah. Mengembalikan hasil penyiapan, BUKAN hasil eksekusi.
   * F006 aturan 1: UI menampilkan reported, jadi pemanggil harus menunggu ack.
   */
  kirimPerintah(
    deviceId: string, aksi: AksiAktuator, nilai: number | string, ttlDetik = 10,
  ): { ok: boolean; alasan?: string; cmdId?: string } {
    const cmdId = buatCmdId();
    const siap = this.registry.siapkanPerintah(deviceId, aksi, nilai, cmdId, ttlDetik);
    if (!siap.ok || !siap.pesan) return { ok: false, alasan: siap.alasan };

    const ts = Date.now();
    this.dikirimTs.set(cmdId, ts);
    // Pengantaran ke perangkat. Node fisik akan menerima lewat MQTT topic yang sama.
    this.node.get(deviceId)?.terimaPerintah(siap.pesan, ts);
    return { ok: true, cmdId };
  }

  /** Mengirim ulang perintah yang sama. Harus idempoten (F005 invarian 2). */
  kirimUlang(deviceId: string, cmdId: string, aksi: AksiAktuator, nilai: number | string): void {
    const ts = this.dikirimTs.get(cmdId) ?? Date.now();
    this.node.get(deviceId)?.terimaPerintah({ cmdId, aksi, nilai, ttlDetik: 10 }, ts);
  }

  ringkasan(unitId?: string): RingkasanPerangkat[] {
    const daftar = unitId ? this.registry.perUnit(unitId) : this.registry.semua();
    return daftar.map((p: Perangkat) => ({
      deviceId: p.deviceId, unitId: p.unitId, slotId: p.slotId, sumber: p.sumber,
      status: this.registry.status(p), drift: p.drift,
      desired: p.desired, reported: p.reported,
    }));
  }

  /** F007: panel ringkasan `1 fisik, 9 simulasi` selalu terlihat. */
  hitungSumber(unitId?: string): { fisik: number; simulasi: number } {
    const r = this.ringkasan(unitId);
    return {
      fisik: r.filter((x) => x.sumber === 'fisik').length,
      simulasi: r.filter((x) => x.sumber === 'simulasi').length,
    };
  }

  metrikTerakhir(deviceId: string, metrik: Metrik) {
    return this.bus.nilaiTerakhir(deviceId, metrik);
  }

  ambilArsip(unitId: string, peran: Peran = 'penghuni'): ArsipRumah | null {
    const a = this.arsipPerId.get(unitId);
    if (!a) return null;
    return saringArsipPeran(a, peran);
  }

  catatPerubahanAsBuilt(unitId: string, input: InputCatatPerubahan): VersiAsBuilt {
    const a = this.arsipPerId.get(unitId);
    if (!a) throw new Error(`Unit ${unitId} tidak ditemukan`);
    const baru = catatPerubahan(a, input);
    this.arsipPerId.set(unitId, baru);
    const versi = baru.riwayat[baru.riwayat.length - 1]!;
    this.bus.terbitkan({
      ts: Date.now(),
      deviceId: 'hub-arsip',
      sumber: 'simulasi',
      jenis: 'state_change',
      unitId,
      data: { peristiwa: 'perubahan_as_built', nomorVersi: versi.nomorVersi, aktor: versi.aktor, kategori: versi.kategori },
    });
    return versi;
  }

  cetakLembarTukang(unitId: string): string {
    const unit = this.unitPerId.get(unitId);
    const a = this.arsipPerId.get(unitId);
    if (!unit || !a) throw new Error(`Unit ${unitId} tidak ditemukan`);
    return cetakLembarSkemaTukang(unit, a);
  }
}
