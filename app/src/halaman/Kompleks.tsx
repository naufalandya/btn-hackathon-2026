/**
 * Kompleks & Portofolio — ruang kerja pengelola kawasan dan pengembang.
 *
 * Satu klik dari sel unit di sini mendarat langsung di halaman Twin unit
 * tersebut, membawa serta `?unit=` di URL. Dulu "zoom out ke 500 unit" adalah
 * overlay layar penuh yang menutup seluruh aplikasi dan harus ditutup lagi;
 * sekarang ia halaman biasa yang bisa ditautkan dan dibagikan.
 */
import { DashboardKlaster } from '../Klaster.tsx';

export function HalKompleks() {
  return (
    <div className="hal-dok gulir">
      <DashboardKlaster mode="kompleks" />
    </div>
  );
}
