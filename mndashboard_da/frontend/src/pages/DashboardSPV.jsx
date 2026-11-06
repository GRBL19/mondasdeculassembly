import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  FileSpreadsheet,
  Printer,
  Calendar,
  Layers,
  Clock,
  Activity,
  AlertOctagon,
  RefreshCw,
  Check
} from 'lucide-react';

const DashboardSPV = () => {
  const [downtimeList, setDowntimeList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterVarian, setFilterVarian] = useState('ALL');
  const [alertFilter, setAlertFilter] = useState('ALL');
  const [message, setMessage] = useState({ type: '', text: '' });

  // 9 Varian PET Preform (Januari–Juli 2026 - Tabel 1.1)
  const variantData = [
    { varian: '17.0 GR Clear', efisiensi: 8.89, selisih: -83.11, dt: 101.24 },
    { varian: '12.5 GR HY/HPP Clear', efisiensi: 36.36, selisih: -55.64, dt: 14.25 },
    { varian: '9.12 GR SIPA Blue Aqua', efisiensi: 58.68, selisih: -33.32, dt: 107.30 },
    { varian: '9.12 GR SIPA Clear', efisiensi: 60.67, selisih: -31.33, dt: 0.16 },
    { varian: '24.8 GR Hypet Blue AWI', efisiensi: 86.80, selisih: -5.20, dt: 15.06 },
    { varian: '24.8 GR Hypet Clear', efisiensi: 87.71, selisih: -4.29, dt: 0.50 },
    { varian: '14 GR Hypet (UI-)', efisiensi: 96.48, selisih: +4.48, dt: 7.18 },
    { varian: '24.8 GR Hypet Blue Aqua', efisiensi: 97.80, selisih: +5.80, dt: 2.51 },
    { varian: '14.5 GR', efisiensi: 102.48, selisih: +10.48, dt: 38.75 }
  ];

  // Top 5 Alarm Pareto Data
  const paretoData = [
    { alarm: 'Alarm Mold Sensor Not Clear', persentase: 27, kumulatif: 27, dtJam: 77.48, isHighlight: true },
    { alarm: 'Hydraulic Oil Temp High', persentase: 22, kumulatif: 49, dtJam: 63.13, isHighlight: false },
    { alarm: 'Robot Gripper Position Error', persentase: 18, kumulatif: 67, dtJam: 51.65, isHighlight: false },
    { alarm: 'Clamping Force Fluctuation', persentase: 15, kumulatif: 82, dtJam: 43.04, isHighlight: false },
    { alarm: 'Nozzle Temp Deviation', persentase: 11, kumulatif: 93, dtJam: 31.56, isHighlight: false },
    { alarm: 'Lain-lain (Utility & Material)', persentase: 7, kumulatif: 100, dtJam: 20.09, isHighlight: false }
  ];

  const fetchDowntime = async () => {
    try {
      const res = await api.get('/downtime');
      if (res.data?.success) {
        setDowntimeList(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching SPV data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDowntime();
  }, []);

  const filteredDowntimes = downtimeList.filter(item => {
    if (filterVarian !== 'ALL' && item.varian?.nama_varian !== filterVarian) return false;
    if (alertFilter === 'ANOMALI' && item.status_data === 'Valid') return false;
    if (alertFilter === 'VALID' && item.status_data !== 'Valid') return false;
    return true;
  });

  const handleApproveData = async (id) => {
    try {
      await api.put(`/downtime/${id}`, { status_data: 'Valid' });
      setMessage({ type: 'success', text: `Downtime #${id} berhasil divalidasi dan disetujui SPV!` });
      fetchDowntime();
    } catch (e) {
      setMessage({ type: 'error', text: 'Gagal memvalidasi data' });
    }
  };

  const handleDeleteData = async (id) => {
    if (!window.confirm(`Yakin ingin menghapus rekaman downtime #${id}?`)) return;
    try {
      await api.delete(`/downtime/${id}`);
      setMessage({ type: 'success', text: `Rekaman downtime #${id} berhasil dihapus.` });
      fetchDowntime();
    } catch (e) {
      setMessage({ type: 'error', text: 'Gagal menghapus data' });
    }
  };

  const handleExportCSV = () => {
    if (downtimeList.length === 0) return;
    const headers = [
      'ID', 'Mesin', 'Varian', 'Kategori', 'Alarm/Penyebab', 'Waktu Mulai', 'Waktu Selesai',
      'Durasi (Menit)', 'Status Data', 'Catatan Anomali', 'Status Penanganan'
    ];
    const rows = downtimeList.map(d => [
      d.id,
      `"${d.mesin?.nama_mesin || 'Husky 7'}"`,
      `"${d.varian?.nama_varian || '-'}"`,
      `"${d.kategori?.tipe}: ${d.kategori?.nama || ''}"`,
      `"${d.alarm?.nama_alarm || d.penyebab || '-'}"`,
      d.waktu_mulai,
      d.waktu_selesai || '-',
      d.durasi_menit || 0,
      d.status_data,
      `"${(d.catatan_anomali || '').replace(/"/g, '""')}"`,
      d.penanganan?.status || 'Dilaporkan'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Executive_Report_SPV_Husky7_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-6 font-sans">
      {/* ---------------- 1. HEADER EXECUTIVE SPV ---------------- */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-husky-700 animate-pulse"></span>
            <h2 className="text-lg font-bold text-husky-950 tracking-tight">Executive Dashboard SPV Produksi</h2>
          </div>
          <p className="text-xs text-husky-800/70 mt-0.5">
            Monitoring Agregat Efisiensi Mesin Husky 7, Analisis Pareto Downtime, & Validasi Kualitas Data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchDowntime}
            className="p-2 text-husky-700 hover:text-husky-950 bg-husky-50 hover:bg-husky-100 rounded-xl border border-husky-100 transition"
            title="Refresh Data"
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-husky-700 hover:bg-husky-800 text-white text-xs font-bold rounded-xl shadow-sm transition inline-flex items-center space-x-1.5"
          >
            <FileSpreadsheet size={15} />
            <span>Ekspor Excel/CSV</span>
          </button>
          <button
            onClick={handlePrintPDF}
            className="px-3.5 py-2 bg-husky-900 hover:bg-husky-950 text-husky-100 text-xs font-bold rounded-xl shadow-sm transition inline-flex items-center space-x-1.5"
          >
            <Printer size={15} />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {message.text && (
        <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-sm animate-in fade-in ${
          message.type === 'success' ? 'bg-husky-100 text-husky-950 border border-husky-300' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center space-x-2">
            {message.type === 'success' ? <CheckCircle2 size={16} className="text-husky-700" /> : <AlertTriangle size={16} />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage({ type: '', text: '' })} className="underline font-bold text-xs">
            Tutup
          </button>
        </div>
      )}

      {/* ---------------- 2. 4 KPI METRIC CARDS ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-husky-800/70 mb-2">
            <span className="font-bold uppercase tracking-wider text-[11px]">Efisiensi Real-Time</span>
            <span className="text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded-full text-[10px] flex items-center gap-0.5">
              <TrendingDown size={12} /> -6.04 poin
            </span>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-husky-950 tracking-tight">85.96%</span>
            <span className="text-xs font-semibold text-husky-800/60">/ Target 92%</span>
          </div>
          <div className="w-full bg-husky-100 h-2 rounded-full mt-3 overflow-hidden">
            <div className="bg-husky-700 h-full rounded-full" style={{ width: '85.96%' }}></div>
          </div>
          <p className="text-[10px] text-husky-800/60 mt-2 font-medium">Total Output OK ÷ Target Output</p>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-husky-800/70 mb-2">
            <span className="font-bold uppercase tracking-wider text-[11px]">Total Downtime Mesin</span>
            <span className="text-husky-700 font-mono text-[10px] font-bold">Jan–Jul 2026</span>
          </div>
          <div className="text-3xl font-black text-husky-950 tracking-tight">286.95 <span className="text-sm font-semibold text-husky-700">Jam</span></div>
          <div className="flex items-center justify-between text-[11px] mt-3 pt-2 border-t border-husky-100">
            <span className="text-red-700 font-bold">Mold: 170.08 Jam (59%)</span>
            <span className="text-husky-800 font-medium">M/C: 110.87 Jam</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-husky-800/70 mb-2">
            <span className="font-bold uppercase tracking-wider text-[11px]">Kepatuhan AM Sensor</span>
            <span className="text-husky-700 font-bold bg-husky-100 px-2 py-0.5 rounded-full text-[10px] flex items-center gap-0.5 border border-husky-300">
              <TrendingUp size={12} /> Shift OK
            </span>
          </div>
          <div className="text-3xl font-black text-husky-700 tracking-tight">94.20%</div>
          <div className="w-full bg-husky-100 h-2 rounded-full mt-3 overflow-hidden">
            <div className="bg-husky-700 h-full rounded-full" style={{ width: '94.2%' }}></div>
          </div>
          <p className="text-[10px] text-husky-800/60 mt-2 font-medium">Pemeriksaan Harian: Bersih, Posisi, Kabel</p>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-husky-800/70 mb-2">
            <span className="font-bold uppercase tracking-wider text-[11px]">Realisasi PM Sensor</span>
            <span className="text-husky-700 font-bold bg-husky-100 px-2 py-0.5 rounded-full text-[10px] border border-husky-300">
              Tepat Waktu
            </span>
          </div>
          <div className="text-3xl font-black text-husky-950 tracking-tight">4 / 4 <span className="text-sm font-semibold text-husky-700">Item</span></div>
          <div className="flex items-center justify-between text-[11px] mt-3 pt-2 border-t border-husky-100">
            <span className="text-husky-800 font-semibold">100% Sesuai Rencana</span>
            <span className="text-husky-700 font-mono text-[10px]">EN 13306</span>
          </div>
        </div>
      </div>

      {/* ---------------- 3. CHARTS GRID (BAR EFISIENSI & PARETO ALARM) ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CHART 1: BAR CHART EFISIENSI PER VARIAN (7 Kolom) */}
        <div className="lg:col-span-7 bg-white rounded-3xl shadow-sm border border-husky-100 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-husky-100 gap-2">
            <div>
              <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider flex items-center gap-2">
                <BarChart3 size={17} className="text-husky-700" />
                Efisiensi Produksi per Varian (Gambar 1.1)
              </h3>
              <p className="text-[11px] text-husky-800/70">
                Garis penanda vertikal menandakan <strong>Target Efisiensi 92%</strong>
              </p>
            </div>
            <div className="flex items-center space-x-3 text-[11px]">
              <span className="flex items-center space-x-1 font-semibold text-husky-700">
                <span className="w-2.5 h-2.5 rounded bg-husky-700 inline-block"></span>
                <span>&ge; 92% (Tercapai)</span>
              </span>
              <span className="flex items-center space-x-1 font-semibold text-red-600">
                <span className="w-2.5 h-2.5 rounded bg-red-500 inline-block"></span>
                <span>&lt; 92% (Di Bawah)</span>
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {variantData.map((v) => {
              const isAboveTarget = v.efisiensi >= 92;
              return (
                <div key={v.varian} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-husky-900">{v.varian}</span>
                    <span className={`font-mono font-bold ${isAboveTarget ? 'text-husky-700' : 'text-red-600'}`}>
                      {v.efisiensi.toFixed(2)}% ({v.selisih > 0 ? `+${v.selisih.toFixed(2)}` : v.selisih.toFixed(2)})
                    </span>
                  </div>
                  <div className="w-full bg-husky-50 h-4 rounded-lg relative overflow-hidden flex items-center border border-husky-100">
                    <div
                      className={`h-full rounded-md transition-all duration-500 ${
                        isAboveTarget ? 'bg-husky-700' : 'bg-red-500'
                      }`}
                      style={{ width: `${Math.min(100, v.efisiensi)}%` }}
                    ></div>
                    {/* Target line 92% */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-husky-950 border-l border-dashed border-white z-10"
                      style={{ left: '92%' }}
                      title="Target Perusahaan: 92%"
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-husky-900 bg-husky-50 p-3 rounded-2xl border border-husky-100 mt-2">
            💡 <strong>Analisis:</strong> 6 dari 9 varian berada di bawah target 92%. Variansi terendah adalah <strong>17.0 GR Clear (8.89%)</strong> dengan downtime 101.24 jam.
          </div>
        </div>

        {/* CHART 2: PARETO TOP 5 ALARM (5 Kolom) */}
        <div className="lg:col-span-5 bg-white rounded-3xl shadow-sm border border-husky-100 p-6 space-y-4">
          <div className="pb-3 border-b border-husky-100">
            <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider flex items-center gap-2">
              <AlertOctagon size={17} className="text-husky-700" />
              Pareto Alarm Downtime (Gambar 1.3)
            </h3>
            <p className="text-[11px] text-husky-800/70">
              Prinsip 80/20: Analisis frekuensi gangguan Husky 7
            </p>
          </div>

          <div className="space-y-3">
            {paretoData.map((p, idx) => (
              <div
                key={p.alarm}
                className={`p-3 rounded-2xl border transition ${
                  p.isHighlight
                    ? 'border-husky-700 bg-husky-100 text-husky-950 shadow-sm'
                    : 'border-husky-100 bg-husky-50/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <div className="flex items-center space-x-1.5 font-bold">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] text-white ${p.isHighlight ? 'bg-husky-700' : 'bg-husky-800'}`}>
                      {idx + 1}
                    </span>
                    <span className={p.isHighlight ? 'text-husky-950 font-black' : 'text-husky-900'}>
                      {p.alarm}
                    </span>
                  </div>
                  <span className={`font-mono font-bold ${p.isHighlight ? 'text-husky-900' : 'text-husky-700'}`}>
                    {p.persentase}% ({p.dtJam} Jam)
                  </span>
                </div>

                <div className="w-full bg-white h-2 rounded-full overflow-hidden border border-husky-200 mt-1.5">
                  <div
                    className={`h-full rounded-full ${p.isHighlight ? 'bg-husky-700' : 'bg-husky-300'}`}
                    style={{ width: `${(p.persentase / 27) * 100}%` }}
                  ></div>
                </div>

                <div className="flex justify-between items-center text-[10px] text-husky-800/70 mt-1 font-medium">
                  <span>Kontribusi: {p.persentase}%</span>
                  <span className="font-mono font-semibold">Kumulatif: {p.kumulatif}%</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-husky-100 rounded-2xl border border-husky-300 text-husky-950 text-xs">
            🌟 <strong>Fokus Capstone:</strong> <em>Alarm Mold Sensor Not Clear</em> menyumbang <strong>27%</strong> downtime. Standarisasi checklist AM dan alur eskalasi dirancang untuk menurunkan frekuensi alarm ini.
          </div>
        </div>
      </div>

      {/* ---------------- 4. TABEL DOWNTIME & VALIDASI ANOMALI SPV ---------------- */}
      <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-husky-100 gap-3">
          <div>
            <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck size={18} className="text-husky-700" />
              Validasi Catatan Downtime & Deteksi Anomali
            </h3>
            <p className="text-xs text-husky-800/70">
              Penandaan otomatis untuk catatan tumpang tindih (*overlap*), durasi ekstrem, atau isian tak wajar
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={filterVarian}
              onChange={(e) => setFilterVarian(e.target.value)}
              className="p-2 bg-husky-50 border border-husky-100 rounded-xl text-xs text-husky-950"
            >
              <option value="ALL">Semua Varian Preform</option>
              {variantData.map(v => (
                <option key={v.varian} value={v.varian}>{v.varian}</option>
              ))}
            </select>

            <select
              value={alertFilter}
              onChange={(e) => setAlertFilter(e.target.value)}
              className="p-2 bg-husky-50 border border-husky-100 rounded-xl text-xs font-semibold text-husky-950"
            >
              <option value="ALL">Semua Status Data</option>
              <option value="ANOMALI">⚠️ Anomali / Perlu Validasi Saja</option>
              <option value="VALID">✓ Valid Saja</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-husky-50 text-husky-900 uppercase font-bold border-b border-husky-100">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Waktu Mulai</th>
                <th className="p-3">Varian</th>
                <th className="p-3">Alarm / Gejala</th>
                <th className="p-3">Durasi</th>
                <th className="p-3">Penanda Validasi (Alert Tag)</th>
                <th className="p-3">Status Data</th>
                <th className="p-3 text-right">Aksi Validasi SPV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-husky-50">
              {filteredDowntimes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-husky-800/60">
                    Tidak ada catatan downtime pada kriteria filter ini.
                  </td>
                </tr>
              ) : (
                filteredDowntimes.map((d) => {
                  const isAnomali = d.status_data !== 'Valid';
                  return (
                    <tr key={d.id} className={isAnomali ? 'bg-husky-100/40 hover:bg-husky-100/70' : 'hover:bg-husky-50'}>
                      <td className="p-3 font-mono font-bold text-husky-950">#{d.id}</td>
                      <td className="p-3 font-mono text-husky-800">
                        {new Date(d.waktu_mulai).toLocaleString('id-ID')}
                      </td>
                      <td className="p-3 font-medium text-husky-950">{d.varian?.nama_varian || '-'}</td>
                      <td className="p-3 text-husky-900">{d.alarm?.nama_alarm || d.penyebab || '-'}</td>
                      <td className="p-3 font-mono font-bold text-husky-950">
                        {d.durasi_menit ? `${d.durasi_menit} mnt` : 'Sedang Berlangsung'}
                      </td>
                      <td className="p-3">
                        {isAnomali ? (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                            <AlertTriangle size={12} className="text-amber-700" />
                            <span>{d.catatan_anomali || 'Pemeriksaan Kewajaran'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-husky-100 text-husky-950 border border-husky-300">
                            <Check size={12} className="text-husky-700" />
                            <span>Terverifikasi Wajar</span>
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-semibold">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${isAnomali ? 'bg-red-100 text-red-800' : 'bg-husky-100 text-husky-900'}`}>
                          {d.status_data}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                        {isAnomali ? (
                          <>
                            <button
                              onClick={() => handleApproveData(d.id)}
                              className="px-2.5 py-1 bg-husky-700 hover:bg-husky-800 text-white font-bold rounded-lg text-xs transition inline-flex items-center space-x-1"
                              title="Setujui Data Menjadi Valid"
                            >
                              <Check size={13} />
                              <span>Setujui</span>
                            </button>
                            <button
                              onClick={() => handleDeleteData(d.id)}
                              className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-800 font-bold rounded-lg text-xs transition"
                              title="Hapus Rekaman Anomali"
                            >
                              Hapus
                            </button>
                          </>
                        ) : (
                          <span className="text-husky-700/60 text-[11px] font-semibold italic">OK</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DashboardSPV;
