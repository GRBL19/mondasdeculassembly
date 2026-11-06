import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  FileSpreadsheet,
  Download,
  Filter,
  CheckCircle,
  AlertCircle,
  Search,
  Calendar
} from 'lucide-react';

const QaDashboard = () => {
  const [downtimeData, setDowntimeData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-07-31');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/downtime');
      if (res.data?.success) {
        setDowntimeData(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (downtimeData.length === 0) return;

    const headers = [
      'ID', 'Mesin', 'Varian Preform', 'Kategori Tipe', 'Kelompok DT', 'Kode Alarm',
      'Nama Alarm', 'Pencatat (Operator)', 'Waktu Mulai', 'Waktu Selesai',
      'Durasi (Menit)', 'Status Data', 'Status Penanganan', 'Tindakan Perbaikan'
    ];

    const rows = downtimeData.map(d => [
      d.id,
      `"${d.mesin?.nama_mesin || 'Husky 7'}"`,
      `"${d.varian?.nama_varian || '-'}"`,
      d.kategori?.tipe || '',
      `"${d.kategori?.kelompok || ''}"`,
      d.alarm?.kode_alarm || '-',
      `"${d.alarm?.nama_alarm || d.penyebab || '-'}"`,
      `"${d.pencatat?.nama || '-'}"`,
      d.waktu_mulai,
      d.waktu_selesai || '-',
      d.durasi_menit || 0,
      d.status_data,
      d.penanganan?.status || 'Dilaporkan',
      `"${(d.penanganan?.tindakan || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_QA_Downtime_Husky7_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredData = downtimeData.filter(d => {
    const text = `${d.varian?.nama_varian || ''} ${d.alarm?.nama_alarm || ''} ${d.penyebab || ''}`.toLowerCase();
    return text.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-husky-950">Modul QA: Laporan & Rekapitulasi Downtime</h2>
          <p className="text-xs text-husky-800/70">Pusat Laporan Riwayat Gangguan, Analisis Mutu Preform, & Ekspor Data</p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-xs font-bold px-3 py-1 bg-husky-100 text-husky-950 border border-husky-300 rounded-xl">
            Peran: QA
          </span>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-husky-700 hover:bg-husky-800 text-white text-xs font-bold rounded-xl shadow-sm transition inline-flex items-center space-x-2"
          >
            <Download size={15} />
            <span>Ekspor Laporan (Excel/CSV)</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-husky-700/60" />
            <input
              type="text"
              placeholder="Cari varian, alarm, atau keterangan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-husky-50 border border-husky-100 rounded-xl text-husky-950 text-xs"
            />
          </div>

          <div className="flex items-center space-x-2 text-husky-900 text-xs font-medium">
            <Calendar size={15} className="text-husky-700" />
            <span>Periode:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="p-1.5 bg-husky-50 border border-husky-100 rounded-lg text-xs"
            />
            <span>s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="p-1.5 bg-husky-50 border border-husky-100 rounded-lg text-xs"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-husky-100">
          <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-husky-700" />
            Data Rekapitulasi Downtime Mesin Husky 7 ({filteredData.length} Baris)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-husky-50 text-husky-950 uppercase font-bold border-b border-husky-100">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Waktu Mulai</th>
                <th className="p-3">Varian Preform</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Alarm / Masalah</th>
                <th className="p-3">Durasi</th>
                <th className="p-3">Status Data</th>
                <th className="p-3">Status Penanganan</th>
                <th className="p-3">Tindakan Teknisi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-husky-50">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-husky-800/60">
                    Belum ada rekaman downtime pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredData.map((d) => (
                  <tr key={d.id} className="hover:bg-husky-50">
                    <td className="p-3 font-bold text-husky-950 font-mono">#{d.id}</td>
                    <td className="p-3 font-mono text-husky-800">
                      {new Date(d.waktu_mulai).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 font-medium text-husky-950">
                      {d.varian?.nama_varian || '-'}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        d.kategori?.tipe === 'Planned' ? 'bg-husky-100 text-husky-950 border border-husky-300' : 'bg-red-100 text-red-800'
                      }`}>
                        {d.kategori?.tipe}: {d.kategori?.kelompok}
                      </span>
                    </td>
                    <td className="p-3 text-husky-900">
                      {d.alarm?.nama_alarm || d.penyebab || '-'}
                    </td>
                    <td className="p-3 font-mono font-bold text-husky-950">
                      {d.durasi_menit ? `${d.durasi_menit} mnt` : 'Berlangsung'}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-husky-100 text-husky-950 border border-husky-300">
                        {d.status_data}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-husky-50 text-husky-900 border border-husky-100">
                        {d.penanganan?.status || 'Dilaporkan'}
                      </span>
                    </td>
                    <td className="p-3 text-husky-800/80 max-w-xs truncate" title={d.penanganan?.tindakan}>
                      {d.penanganan?.tindakan || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default QaDashboard;
