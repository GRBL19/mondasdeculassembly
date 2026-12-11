import React from 'react';
import { AlertOctagon, ClipboardCheck, ShieldAlert } from 'lucide-react';

const OperatorSopPage = () => {
  return (
    <div className="space-y-5 font-sans">
      <h2 className="text-lg font-bold text-husky-950">SOP Operasional</h2>

      <section className="bg-white rounded-2xl border border-husky-100 p-5 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-husky-950"><AlertOctagon size={17} /> Pencatatan Downtime</h3>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-husky-900">
          <li>Pastikan kondisi mesin aman. Ikuti prosedur penghentian dan pengamanan mesin yang berlaku di area kerja.</li>
          <li>Pilih varian, jenis downtime Planned atau Unplanned, dan kategori yang sesuai.</li>
          <li>Catat waktu mulai serta gejala yang terlihat, lalu simpan laporan.</li>
          <li>Jika gangguan tidak dapat ditangani sesuai kewenangan, eskalasikan ke Teknisi melalui sistem.</li>
        </ol>
      </section>

      <section className="bg-white rounded-2xl border border-husky-100 p-5 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-husky-950"><ClipboardCheck size={17} /> Autonomous Maintenance</h3>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-husky-900">
          <li>Lakukan pemeriksaan pada awal shift atau sebelum mesin mulai beroperasi.</li>
          <li>Centang setiap pemeriksaan yang sudah dilakukan; biarkan item yang belum selesai tidak dicentang.</li>
          <li>Simpan checklist agar hasil dan item yang belum selesai dapat ditinjau SPV.</li>
        </ol>
      </section>

      <section className="bg-white rounded-2xl border border-husky-100 p-5 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-husky-950"><ShieldAlert size={17} /> Keselamatan Kerja Manufaktur Plastik</h3>
        <ul className="list-disc pl-5 space-y-2 text-sm text-husky-900">
          <li>Gunakan APD sesuai bahaya pekerjaan dan aturan area produksi.</li>
          <li>Jangan melepas atau menonaktifkan pelindung mesin; jauhkan tangan dari mold, clamping, robot, dan bagian bergerak.</li>
          <li>Untuk pembersihan atau perawatan, hentikan dan isolasi sumber energi sesuai prosedur perusahaan; pekerjaan perawatan hanya dilakukan personel berwenang.</li>
          <li>Ikuti lembar data keselamatan bahan untuk resin, pewarna, pelumas, dan bahan pembersih; jaga area bebas tumpahan serta serpihan plastik.</li>
          <li>Laporkan kondisi tidak aman, kebocoran, bau/asap tidak wajar, atau kerusakan kepada atasan dan petugas terkait.</li>
        </ul>
      </section>
    </div>
  );
};

export default OperatorSopPage;
