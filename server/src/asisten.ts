/**
 * F101 Antarmuka Chat, F104 Perintah Aktuator & Konfirmasi.
 *
 * Urutannya yang menentukan, dan tidak boleh ditukar:
 *
 *   ucapan -> intent LOKAL (F102) -> pagar DI KODE (F107) -> alat (F103) -> jawaban
 *
 * LLM tidak ada di jalur ini sama sekali. Delapan intent demo-kritis dijawab
 * tanpa jaringan, tanpa model, dan tanpa yang bisa menggantung 20 detik di
 * depan juri. LLM baru boleh dipertimbangkan kalau `perluLlm` bernilai true,
 * dan itu pun dengan batas waktu -- lihat `jawab()`.
 *
 * F101 aturan 3 yang tidak boleh dilanggar demi kelancaran bahasa: SETIAP
 * jawaban numerik menyebut sumber datanya. Kalimat yang enak dibaca tapi
 * menyembunyikan bahwa angkanya dari simulasi adalah kalimat yang salah.
 * F101 aturan 5: maksimal 3 kalimat kecuali diminta rinci.
 */
import {
  cocokkanIntent, kalimatKonfirmasi, periksaPagar, INFO_MODE_RUMAH,
  type Intent, type JenisPermintaan, type Peran, type Sirkuit, type SumberPerangkat, type ModeRumah,
} from '@sigap/shared';
import type { Hub } from './hub.ts';
import { KotakAlat, SATUAN, type NamaAlat } from './alat.ts';
import { LABEL_POLA } from './listrik.ts';

export interface Jawaban {
  teks: string;
  intent: Intent | null;
  /** Alat yang benar-benar dipanggil. Ditampilkan supaya bisa diaudit. */
  alatDipakai: readonly NamaAlat[];
  /** F101 aturan 1: ruangan yang disebut, supaya bisa diklik ke kamera. */
  ruanganTerkait: readonly string[];
  /** Terisi bila jawaban ini sedang menunggu "ya" atau "batal". */
  menungguKonfirmasi: PermintaanTertunda | null;
  /** True hanya kalau LLM memang perlu dipanggil (di luar 8 intent). */
  perluLlm: boolean;
  /** F007: apakah jawaban ini memuat angka, dan dari sumber apa. */
  adaAngka: boolean;
}

export interface PermintaanTertunda {
  jenis: JenisPermintaan;
  deviceId: string;
  aksi: 'set_servo' | 'set_relay' | 'buzzer';
  nilai: number | string;
  ringkas: string;
}

/** F102 aturan 3: batas waktu LLM. Lewat dari ini, fallback dengan pesan jelas. */
export const BATAS_LLM_MS = 4000;

export class Asisten {
  private hub: Hub;
  private alat: KotakAlat;
  private peran: Peran;
  private unitId: string;
  private tertunda: PermintaanTertunda | null = null;

  constructor(hub: Hub, unitId: string, peran: Peran = 'penghuni') {
    this.hub = hub;
    this.alat = new KotakAlat(hub);
    this.unitId = unitId;
    this.peran = peran;
  }

  kotakAlat(): KotakAlat { return this.alat; }
  permintaanTertunda(): PermintaanTertunda | null { return this.tertunda; }

  /** Dipakai saat unit aktif di twin berganti. */
  gantiUnit(unitId: string): void {
    this.unitId = unitId;
    this.tertunda = null;
  }

  jawab(ucapan: string): Jawaban {
    const h = cocokkanIntent(ucapan);

    // Konfirmasi ditangani lebih dulu: kalau ada permintaan tertunda, "ya"
    // berarti jawaban atas permintaan itu, bukan ucapan baru.
    if (this.tertunda && h.intent === 'konfirmasi_ya') return this.lanjutkanTertunda();
    if (this.tertunda && h.intent === 'konfirmasi_tidak') {
      const r = this.tertunda.ringkas;
      this.tertunda = null;
      return this.kosong(`Dibatalkan. ${r} tidak dijalankan.`, h.intent);
    }
    // Konfirmasi yang datang tanpa permintaan tertunda: jangan diam-diam
    // dianggap setuju atas sesuatu.
    if (h.intent === 'konfirmasi_ya' || h.intent === 'konfirmasi_tidak') {
      return this.kosong('Tidak ada yang sedang menunggu konfirmasi.', h.intent);
    }

    switch (h.intent) {
      case 'matikan_deteksi': return this.tolakMatikanDeteksi();
      case 'status_keselamatan': return this.statusKeselamatan();
      case 'jelaskan_alarm': return this.jelaskanAlarm();
      case 'cek_listrik': return this.cekListrik();
      case 'cek_suhu': return this.cekSuhu(h.sasaran);
      case 'cek_kebocoran': return this.cekKebocoran();
      case 'buka_garasi': return this.garasi('buka_garasi', 90);
      case 'tutup_garasi': return this.garasi('tutup_garasi', 0);
      case 'matikan_sirkuit': return this.matikanSirkuit(h.sasaran);
      case 'ganti_mode_rumah': return this.gantiModeRumah(h.sasaran);
      case 'cek_mode_rumah': return this.cekModeRumah();
      case 'cek_arsip_rumah': return this.cekArsipRumah();
      default: break;
    }

    // Aturan 3: hanya di sini LLM boleh dipertimbangkan. Tidak ada satu pun
    // dari 8 intent kritis yang pernah sampai ke titik ini.
    return {
      teks:
        'Pertanyaan ini di luar delapan perintah yang bisa saya jawab tanpa internet. ' +
        'Saya bisa bantu soal keselamatan, listrik, suhu, kebocoran, dan garasi.',
      intent: null, alatDipakai: [], ruanganTerkait: [],
      menungguKonfirmasi: null, perluLlm: true, adaAngka: false,
    };
  }

  // --- penolakan ------------------------------------------------------------

  /**
   * F107 aturan 1. Ditangani SEBELUM semua yang lain dan tanpa menyentuh alat
   * apa pun: tidak ada jalur kode dari sini ke perangkat.
   */
  private tolakMatikanDeteksi(): Jawaban {
    const pagar = periksaPagar(this.peran, 'matikan_deteksi');
    return this.kosong(pagar.alasan, 'matikan_deteksi');
  }

  // --- mode rumah & keamanan -----------------------------------------------

  private gantiModeRumah(sasaran: string | null): Jawaban {
    const pagar = periksaPagar(this.peran, 'ganti_mode_rumah');
    if (!pagar.diizinkan) return this.kosong(pagar.alasan, 'ganti_mode_rumah');

    const valid: ModeRumah[] = ['di_rumah', 'pergi', 'tidur', 'liburan', 'renovasi'];
    if (!sasaran || !valid.includes(sasaran as ModeRumah)) {
      return this.kosong(
        'Sebutkan mode rumah yang diinginkan: di rumah, pergi, tidur, liburan, atau renovasi.',
        'ganti_mode_rumah',
      );
    }

    const modeBaru = sasaran as ModeRumah;
    this.hub.setModeRumah(this.unitId, modeBaru, 'Permintaan chat penghuni', 'manual');
    const info = INFO_MODE_RUMAH[modeBaru];
    return {
      teks: `Mode rumah diubah ke ${info.label}. ${info.keterangan}`,
      intent: 'ganti_mode_rumah',
      alatDipakai: [],
      ruanganTerkait: [],
      menungguKonfirmasi: null,
      perluLlm: false,
      adaAngka: false,
    };
  }

  private cekModeRumah(): Jawaban {
    const mode = this.hub.modeRumah(this.unitId);
    const info = INFO_MODE_RUMAH[mode];
    const intrusi = this.hub.statusIntrusi(this.unitId);
    return {
      teks: `Rumah sedang dalam mode ${info.label}. ${intrusi.ringkasan}`,
      intent: 'cek_mode_rumah',
      alatDipakai: [],
      ruanganTerkait: [],
      menungguKonfirmasi: null,
      perluLlm: false,
      adaAngka: false,
    };
  }

  private cekArsipRumah(): Jawaban {
    const arsip = this.hub.ambilArsip(this.unitId, this.peran);
    if (!arsip) {
      return this.kosong('Data arsip as-built untuk unit ini belum tersedia.', 'cek_arsip_rumah');
    }

    const jml = arsip.riwayat.length;
    const akhir = arsip.riwayat[jml - 1]!;
    const teks =
      `Arsip as-built unit ${this.unitId} saat ini versi v${akhir.nomorVersi} ` +
      `dengan ${jml} catatan riwayat. Perubahan terakhir oleh ${akhir.aktor.nama} ` +
      `(${akhir.aktor.peran}) pada ${akhir.timestamp.slice(0, 10)}: "${akhir.alasan}".`;

    return {
      teks,
      intent: 'cek_arsip_rumah',
      alatDipakai: [],
      ruanganTerkait: [],
      menungguKonfirmasi: null,
      perluLlm: false,
      adaAngka: true,
    };
  }


  // --- bacaan --------------------------------------------------------------

  private statusKeselamatan(): Jawaban {
    const s = this.alat.baca_status_unit(this.peran, this.unitId);
    if (!s.ok || !s.data) return this.kosong(s.alasan, 'status_keselamatan');

    const d = s.data;
    const bahaya = d.temuanAktif.filter((t) => t.tingkat !== 'waspada');
    const label = sumberLabel(d.perangkat);

    if (d.temuanAktif.length === 0 && d.polaListrik.length === 0) {
      return {
        teks: `Tidak ada bahaya aktif di ${d.alamat} sekarang. ${label}`,
        intent: 'status_keselamatan', alatDipakai: ['baca_status_unit'],
        ruanganTerkait: [], menungguKonfirmasi: null, perluLlm: false, adaAngka: true,
      };
    }

    const bagian: string[] = [];
    for (const t of d.temuanAktif) {
      const ruangan = this.namaRuangan(t.ruangan);
      bagian.push(
        `${t.jenis === 'gas' ? 'Gas' : 'Suhu naik cepat'} tingkat ${t.tingkat}` +
        `${ruangan ? ` di ${ruangan}` : ''}${t.dibisukan ? ' (bunyi sedang dibisukan)' : ''}`,
      );
    }
    for (const p of d.polaListrik) bagian.push(`pola listrik: ${p.label}`);

    return {
      // Aturan 5: ringkas. Daftar panjang dibuat satu kalimat, bukan paragraf.
      teks: `${bahaya.length > 0 ? 'Belum aman. ' : 'Ada yang perlu diperhatikan. '}` +
        `${bagian.join('; ')}. ${label}`,
      intent: 'status_keselamatan', alatDipakai: ['baca_status_unit'],
      ruanganTerkait: d.temuanAktif.map((t) => t.ruangan).filter((r): r is string => !!r),
      menungguKonfirmasi: null, perluLlm: false, adaAngka: true,
    };
  }

  /**
   * F105 struktur narasi: APA, DI MANA, DUGAAN, TINDAKAN.
   * Aturan 4: untuk temuan keselamatan, TINDAKAN muncul PERTAMA. Saat gas
   * bocor, orang tidak perlu penjelasan dulu.
   */
  private jelaskanAlarm(): Jawaban {
    const t = this.alat.baca_temuan(this.peran, this.unitId);
    const temuan = (t.data ?? [])[0];

    if (!temuan) {
      const diag = this.hub.diagnosaSegmen(this.unitId);
      if (diag && diag.pola.length > 0) {
        return {
          // Tiga kalimat: ada apa, di mana, atas dasar apa. Pola disebut
          // SEKALI -- `narasiLokasi` sengaja tidak mengulangnya.
          teks:
            `Tidak ada alarm keselamatan, tapi panel membaca ` +
            `${diag.pola.map((p) => LABEL_POLA[p]).join(' dan ')}. ${diag.narasiLokasi}`,
          intent: 'jelaskan_alarm', alatDipakai: ['baca_temuan', 'baca_asbuilt'],
          ruanganTerkait: diag.rentang?.ruangan ?? [],
          menungguKonfirmasi: null, perluLlm: false, adaAngka: true,
        };
      }
      return this.kosong('Tidak ada alarm aktif sekarang.', 'jelaskan_alarm');
    }

    const ruangan = this.namaRuangan(temuan.ruangan);
    const satuan = temuan.jenis === 'gas' ? SATUAN.gas_lpg_ppm : '°C per menit';
    // TINDAKAN pertama (F105 aturan 4).
    const tindakan = temuan.jenis === 'gas'
      ? 'Buka jendela dan pintu sekarang, jangan nyalakan apa pun yang berlistrik, ' +
        'lalu tutup regulator tabung.'
      : 'Keluar dari ruangan itu dan periksa dari jarak aman.';

    return {
      teks:
        `${tindakan} Penyebabnya: ${temuan.jenis === 'gas' ? 'gas LPG' : 'suhu naik cepat'} ` +
        `tingkat ${temuan.tingkat}${ruangan ? ` di ${ruangan}` : ''}, ` +
        `terbaca ${bulat(temuan.nilai)} ${satuan} dari perangkat ${istilahSumber(temuan.sumber)}` +
        `${temuan.mutu !== 'ok' ? `, mutu data ${temuan.mutu}` : ''}. ` +
        `Eskalasi sudah sampai tingkat ${temuan.eskalasiTercapai}.`,
      intent: 'jelaskan_alarm', alatDipakai: ['baca_temuan'],
      ruanganTerkait: temuan.ruangan ? [temuan.ruangan] : [],
      menungguKonfirmasi: null, perluLlm: false, adaAngka: true,
    };
  }

  /**
   * F023 + F024: jawaban memakai persentase terhadap batas dan baseline per
   * jam, bukan arus mentah. "1,4 A" tidak berarti apa pun bagi penghuni;
   * "19% dari batas" dan "lebih tinggi dari kebiasaan jam ini" berarti.
   */
  private cekListrik(): Jawaban {
    const arus = this.alat.baca_metrik(this.peran, this.unitId, 'arus_a');
    if (!arus.ok || !arus.data) {
      // Aturan 1 F103: tidak punya data berarti bilang tidak punya data.
      return this.kosong(arus.alasan, 'cek_listrik', ['baca_metrik']);
    }

    const beban = this.hub.statusBeban(this.unitId);
    const b = arus.data.bacaan[0]!;
    const awal =
      `Arus sekarang ${bulat(b.nilai)} ${b.satuan} di panel, dari perangkat ` +
      `${istilahSumber(b.sumber)}${b.mutu !== 'ok' ? ` (mutu ${b.mutu})` : ''}.`;

    if (!beban) return this.kosong(awal, 'cek_listrik', ['baca_metrik']);

    // Dua kalimat berikutnya dipilih, bukan ditumpuk: F101 aturan 5 membatasi
    // tiga kalimat, dan yang paling berguna didahulukan.
    const lanjut = beban.penyimpangan
      ? beban.penyimpangan.catatan
      : beban.tegangan?.rendah
        ? beban.tegangan.catatanRingkas!
        : beban.terukur
          ? beban.terukur.catatan
          : '';

    const akhir = beban.nominalPerSirkuit.some((n) => n.tingkat !== 'normal')
      ? beban.nominalPerSirkuit
        .filter((n) => n.tingkat !== 'normal')
        .map((n) => `${n.nama} ${Math.round(n.rasioMcb * 100)}% MCB`)
        .join(', ')
      : beban.baseline && !beban.baseline.siap
        ? `Baseline kebiasaan rumah baru ${beban.baseline.jamTerpantau.toFixed(0)} ` +
          'dari 72 jam, jadi yang berlaku masih ambang statis.'
        : '';

    return {
      teks: [awal, lanjut, akhir].filter((x) => x).join(' '),
      intent: 'cek_listrik', alatDipakai: ['baca_metrik', 'baca_asbuilt'],
      ruanganTerkait: [], menungguKonfirmasi: null, perluLlm: false, adaAngka: true,
    };
  }

  /**
   * F051: jawaban memakai INDEKS PANAS dan `jam_di_atas_30`, bukan derajat
   * sesaat. Suhu sesaat tidak bisa dibandingkan antar unit maupun
   * sebelum-sesudah retrofit; jam di atas ambang bisa.
   *
   * Aturan 4: ruangan hasil estimasi ditandai di kalimatnya, tidak pernah
   * disamakan dengan ruangan terukur.
   */
  private cekSuhu(sasaran: string | null): Jawaban {
    const r = this.hub.ringkasanTermal(this.unitId);
    if (!r || r.ruangan.length === 0) {
      return this.kosong(
        'Belum ada sensor suhu yang melaporkan di unit ini, jadi saya tidak punya angkanya.',
        'cek_suhu', ['baca_status_unit']);
    }

    // Pertanyaan umum dijawab dari ruangan TERUKUR yang paling panas.
    // Menjawabnya dari ruangan estimasi akan menyodorkan tebakan sebagai
    // jawaban utama, padahal ada pengukuran yang bisa dipakai.
    const dipilih = sasaran
      ? r.ruangan.filter((x) => x.ruanganId === sasaran)
      : r.ruangan.filter((x) => !x.estimasi);
    if (dipilih.length === 0) {
      return this.kosong(
        `Saya tidak punya angka untuk ${this.namaRuangan(sasaran) ?? sasaran}.`,
        'cek_suhu', ['baca_status_unit']);
    }

    const terpanas = dipilih.reduce((a, b) => (b.indeksC > a.indeksC ? b : a));
    const nama = this.namaRuangan(terpanas.ruanganId) ?? terpanas.ruanganId;
    const terasa = terpanas.indeksBerlaku && terpanas.indeksC > terpanas.suhuC + 0.5
      ? `, terasa seperti ${bulat(terpanas.indeksC)} karena kelembapan ` +
        `${bulat(terpanas.rhPersen ?? 0)} persen`
      : '';
    // F101 aturan 3: sumber data disebut DI KEDUA CABANG. Angka estimasi pun
    // berdiri di atas pengukuran, dan sumber pengukuran itu tetap wajib
    // disebut -- bukan hilang karena kalimatnya sudah panjang.
    const tanda = terpanas.estimasi
      ? ` Angka ini ESTIMASI dari ${this.namaRuangan(terpanas.dasarEstimasi) ?? 'ruangan tetangga'} ` +
        `(perangkat ${istilahSumber('simulasi')}), bukan pengukuran di ruangan itu -- ` +
        'belum ada sensor di sana.'
      : ` Dari perangkat ${istilahSumber('simulasi')}.`;

    return {
      teks: `${nama} ${bulat(terpanas.suhuC)} derajat${terasa}. ${r.narasiRingkas}${tanda}`,
      intent: 'cek_suhu', alatDipakai: ['baca_status_unit'],
      ruanganTerkait: dipilih.map((x) => x.ruanganId),
      menungguKonfirmasi: null, perluLlm: false, adaAngka: true,
    };
  }

  /**
   * Kebocoran air. Tidak ada sensor aliran di template saat ini, jadi
   * jawabannya mengaku -- dan tetap memberi yang memang dimiliki: jarak
   * septic ke sumber air dari data as-built.
   */
  private cekKebocoran(): Jawaban {
    const aliran = this.alat.baca_metrik(this.peran, this.unitId, 'aliran_lpm');
    const pipa = this.alat.baca_asbuilt(this.peran, this.unitId, 'pipa');
    const sni = pipa.data?.sni;

    if (aliran.ok && aliran.data) {
      const b = aliran.data.bacaan[0]!;
      return {
        teks: `Aliran air sekarang ${bulat(b.nilai)} ${b.satuan} dari perangkat ` +
          `${istilahSumber(b.sumber)}.`,
        intent: 'cek_kebocoran', alatDipakai: ['baca_metrik'],
        ruanganTerkait: [], menungguKonfirmasi: null, perluLlm: false, adaAngka: true,
      };
    }

    const tambahan = sni
      ? ` Yang bisa saya sebut dari data as-built: jarak septic ke sumber air ` +
        `${sni.jarakHorizontalM === null ? 'belum lengkap datanya' : `${bulat(sni.jarakHorizontalM)} m`}, ` +
        `status ${sni.status.replace(/_/g, ' ')}.`
      : '';
    return {
      teks:
        'Belum ada sensor aliran air di unit ini, jadi saya tidak bisa bilang ada ' +
        `kebocoran atau tidak.${tambahan}`,
      intent: 'cek_kebocoran', alatDipakai: ['baca_metrik', 'baca_asbuilt'],
      ruanganTerkait: [], menungguKonfirmasi: null, perluLlm: false,
      adaAngka: sni?.jarakHorizontalM !== null && sni !== undefined,
    };
  }

  // --- perintah -------------------------------------------------------------

  private garasi(jenis: 'buka_garasi' | 'tutup_garasi', sudut: number): Jawaban {
    const device = this.cariPerangkat('aktuator_servo');
    if (!device) {
      return this.kosong('Tidak ada perangkat servo garasi di unit ini.', jenis);
    }
    return this.ajukanPerintah(jenis, {
      jenis, deviceId: device, aksi: 'set_servo', nilai: sudut,
      ringkas: jenis === 'buka_garasi' ? 'Buka garasi' : 'Tutup garasi',
    });
  }

  /**
   * F104 aturan 3: perintah ambigu TIDAK DITEBAK pada aksi yang berdampak
   * fisik. "matikan listrik" tanpa menyebut ruangan akan ditanyakan balik.
   */
  private matikanSirkuit(sasaran: string | null): Jawaban {
    const unit = this.hub.unit(this.unitId);
    const sirkuit = sasaran ? this.sirkuitUntukRuangan(sasaran) : undefined;

    if (!sirkuit) {
      return this.kosong(
        kalimatKonfirmasi('matikan_sirkuit', {}) +
        ' Sebutkan ruangannya, misalnya "matikan listrik dapur".',
        'matikan_sirkuit');
    }
    // F027: sirkuit penerangan tidak pernah diputus otomatis, dan lewat chat
    // pun tidak tanpa penghuni tahu akibatnya -- karena itu tetap berdampak.
    const device = this.cariPerangkat('aktuator_relay');
    if (!device) return this.kosong('Tidak ada relay yang bisa memutus sirkuit di unit ini.', 'matikan_sirkuit');

    return this.ajukanPerintah('matikan_sirkuit', {
      jenis: 'matikan_sirkuit', deviceId: device, aksi: 'set_relay', nilai: 'off',
      ringkas: `Matikan sirkuit ${sirkuit.nama}`,
    }, sirkuit);
  }

  /**
   * Satu pintu untuk semua perintah: pagar diperiksa, lalu KONFIRMASI DULU
   * bila kelasnya menuntut. Tidak ada jalur yang melewati langkah ini.
   */
  private ajukanPerintah(
    intent: Intent, p: PermintaanTertunda, sirkuit?: Sirkuit,
  ): Jawaban {
    const pagar = periksaPagar(this.peran, p.jenis);
    if (!pagar.diizinkan) return this.kosong(pagar.alasan, intent);

    if (pagar.butuhKonfirmasi) {
      this.tertunda = p;
      return {
        teks: kalimatKonfirmasi(p.jenis, { sirkuit, namaRuangan: this.petaNamaRuangan() }),
        intent, alatDipakai: [], ruanganTerkait: [],
        menungguKonfirmasi: p, perluLlm: false, adaAngka: false,
      };
    }
    return this.eksekusi(p, intent);
  }

  private lanjutkanTertunda(): Jawaban {
    const p = this.tertunda!;
    this.tertunda = null;
    return this.eksekusi(p, 'konfirmasi_ya');
  }

  /**
   * F104 aturan 1 dan 4: yang dilaporkan adalah `reported`, bukan `desired`.
   *
   * Kalau ack belum masuk, jawabannya "belum terkonfirmasi" -- bukan "sudah
   * tertutup". Inilah yang membuat demo servo-ditahan-tangan meyakinkan:
   * sistem yang mengakui kegagalannya lebih dipercaya daripada sistem yang
   * selalu bilang berhasil.
   */
  private eksekusi(p: PermintaanTertunda, intent: Intent): Jawaban {
    const h = this.alat.kirim_perintah(this.peran, this.unitId, {
      deviceId: p.deviceId, aksi: p.aksi, nilai: p.nilai,
      jenisPermintaan: p.jenis, sudahDikonfirmasi: true,
      jalur: 'chat', aktor: this.peran,
    });

    if (!h.ok || !h.data) {
      return this.kosong(`${p.ringkas} gagal: ${h.alasan}`, intent, ['kirim_perintah']);
    }

    const teks = h.data.terkonfirmasi
      ? `${p.ringkas}: terkonfirmasi perangkat.`
      : `${p.ringkas}: perintah dikirim, BELUM terkonfirmasi perangkat` +
        `${h.data.drift.length > 0 ? ` (drift: ${h.data.drift.join(', ')})` : ''}. ` +
        'Saya tidak bilang berhasil sebelum perangkat membalas.';

    return {
      teks, intent, alatDipakai: ['kirim_perintah'], ruanganTerkait: [],
      menungguKonfirmasi: null, perluLlm: false, adaAngka: false,
    };
  }

  // --- bantu ----------------------------------------------------------------

  /**
   * Sirkuit yang dimaksud ketika penghuni menyebut satu ruangan.
   *
   * BUG BERBAHAYA YANG DICEGAH DI SINI: memilih sirkuit pertama yang punya
   * titik beban di ruangan itu akan memilih `c-penerangan`, karena lampu
   * dapur memang ada di sirkuit penerangan. Artinya "matikan listrik dapur"
   * akan menawarkan pemutusan PENERANGAN SELURUH RUMAH. Orang butuh melihat
   * untuk bisa keluar (F027, F036 aturan 2).
   *
   * Jadi: sirkuit penerangan tidak pernah dipilih untuk permintaan per
   * ruangan, dan di antara sisanya dipilih yang paling terpusat di ruangan
   * itu -- `c-dapur` (2 dari 2 beban di dapur) menang atas `c-outlet`.
   */
  private sirkuitUntukRuangan(ruanganId: string): Sirkuit | undefined {
    const unit = this.hub.unit(this.unitId);
    const kandidat = (unit?.sirkuitListrik ?? [])
      .filter((c) => !c.penerangan)
      .map((c) => ({
        c,
        diRuangan: c.titikBeban.filter((t) => t.ruangan === ruanganId).length,
        total: c.titikBeban.length,
      }))
      .filter((x) => x.diRuangan > 0);

    if (kandidat.length === 0) return undefined;
    kandidat.sort((a, b) => b.diRuangan / b.total - a.diRuangan / a.total);
    return kandidat[0]!.c;
  }

  private cariPerangkat(kapabilitas: 'aktuator_servo' | 'aktuator_relay'): string | null {
    const unit = this.hub.unit(this.unitId);
    const slot = unit?.slotPerangkat.find((s) => s.kapabilitas.includes(kapabilitas));
    return slot ? `sim-${this.unitId}-${slot.slotId}` : null;
  }

  private petaNamaRuangan(): Map<string, string> {
    const unit = this.hub.unit(this.unitId);
    return new Map((unit?.ruangan ?? []).map((r) => [r.id, r.nama]));
  }

  private namaRuangan(id: string | null): string | null {
    if (!id) return null;
    return this.petaNamaRuangan().get(id) ?? id;
  }

  private kosong(teks: string, intent: Intent | null, alat: NamaAlat[] = []): Jawaban {
    return {
      teks, intent, alatDipakai: alat, ruanganTerkait: [],
      menungguKonfirmasi: null, perluLlm: false, adaAngka: false,
    };
  }
}

/**
 * F007: istilah sumber yang dipakai konsisten di chat dan di twin.
 *
 * Ditulis sebagai TABEL, bukan percabangan. Ini bukan soal gaya: pemeriksaan
 * paritas F114 melarang cabang berdasarkan `sumber`, dan di sini memang tidak
 * ada keputusan yang perlu dicabangkan -- hanya dua kata untuk dua nilai.
 * Menambah penanda pengecualian untuk hal seperti ini akan melemahkan
 * pemeriksaannya.
 */
const ISTILAH_SUMBER: Readonly<Record<SumberPerangkat, string>> = {
  fisik: 'fisik',
  simulasi: 'tersimulasi',
};

function istilahSumber(sumber: SumberPerangkat): string {
  return ISTILAH_SUMBER[sumber];
}

function sumberLabel(p: { fisik: number; simulasi: number }): string {
  if (p.fisik === 0) {
    return `Semua ${p.simulasi} perangkat di unit ini tersimulasi, belum ada yang fisik.`;
  }
  return `Dari ${p.fisik} perangkat fisik dan ${p.simulasi} tersimulasi.`;
}

function bulat(n: number): string {
  return n.toFixed(1).replace('.', ',').replace(/,0$/, '');
}
