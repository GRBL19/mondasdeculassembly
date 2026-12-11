import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { getAlarmDisplayName, sanitizeAlarmText } from '../utils/alarmDisplay';
import {
  ShieldCheck,
  CheckSquare,
  AlertTriangle,
  Download,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Send,
  RefreshCw,
  Plus
} from 'lucide-react';

const QaDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'overview';

  const [downtimes, setDowntimes] = useState([]);
  const [loading, setLoading] = useState(true);

  // 9 Varian PET Preform HK 7 Berdasarkan Data Riil Mutu & Reject Jan - Jul 2026
  const PREFORM_VARIANTS = [
    { nama: '14 GR Hypet (UI-)', total_inspeksi: 12850000, defect_qty: 43500, defect_rate: 0.34, quality_rate: '99.66%' },
    { nama: '14.5 GR', total_inspeksi: 34200000, defect_qty: 212000, defect_rate: 0.62, quality_rate: '99.38%' },
    { nama: '24.8 GR hypet Blue Aqua', total_inspeksi: 7900000, defect_qty: 59300, defect_rate: 0.75, quality_rate: '99.25%' },
    { nama: '24.8 GR hypet Blue AWI', total_inspeksi: 4800000, defect_qty: 37400, defect_rate: 0.78, quality_rate: '99.22%' },
    { nama: '9.12 GR SIPA Blue Aqua', total_inspeksi: 6200000, defect_qty: 96100, defect_rate: 1.55, quality_rate: '98.45%' },
    { nama: '12.5 GR HY/HPP Clear', total_inspeksi: 2100000, defect_qty: 33800, defect_rate: 1.61, quality_rate: '98.39%' },
    { nama: '24.8 GR hypet Clear', total_inspeksi: 1600000, defect_qty: 45600, defect_rate: 2.85, quality_rate: '97.15%' },
    { nama: '9.12 GR SIPA Clear', total_inspeksi: 1100000, defect_qty: 43300, defect_rate: 3.94, quality_rate: '96.06%' },
    { nama: '17.0 GR Clear (Trial Mold)', total_inspeksi: 1624621, defect_qty: 221024, defect_rate: 13.60, quality_rate: '63.87%' }
  ];

  // Data Defect Analysis PET Preform
  const DEFECT_DATA = [
    { jenis: 'Flash / Burrs (Sirip Cetakan Berlebih)', count: 215, pct: 31.6, resiko: 'Tinggi', penyebab: 'Clamping pressure drop atau keausan parting line mold' },
    { jenis: 'Gate Stringing / Cacat Gate', count: 142, pct: 20.8, resiko: 'Sedang', penyebab: 'Temperatur hot runner nozzle terlalu tinggi' },
    { jenis: 'Short Shot (Injeksi Tidak Penuh)', count: 118, pct: 17.3, resiko: 'Tinggi', penyebab: 'Downtime mesin mendadak & penurunan volume injeksi awal' },
    { jenis: 'Bubble / Moisture (Gelembung Udara/Lembab)', count: 88, pct: 12.9, resiko: 'Tinggi', penyebab: 'Dryer hopper resin kurang optimal saat restart' },
    { jenis: 'Crystallinity / Haze (Keruh/Buram)', count: 65, pct: 9.5, resiko: 'Sedang', penyebab: 'Fluktuasi suhu pendinginan chiller cetakan' },
    { jenis: 'Sink Mark (Penyusutan Dinding Preform)', count: 52, pct: 7.6, resiko: 'Rendah', penyebab: 'Holding pressure time kurang lama' }
  ];

  // Riwayat Inspeksi Pasca-Downtime
  const [inspections, setInspections] = useState([
    {
      id: 1,
      waktu: '2026-11-04 09:15',
      downtime_ref: 'DT-104',
      varian: '17.0 GR Clear',
      batch: 'B-261104-A',
      shift: 'Shift 1',
      sampel: 300,
      defect_qty: 2,
      defect_type: 'Flash (0.6%)',
      status: 'Passed',
      catatan: 'Dimensi leher preform & berat standar sesuai spesifikasi QA/QC'
    },
    {
      id: 2,
      waktu: '2026-11-03 16:40',
      downtime_ref: 'DT-098',
      varian: '9.12 GR SIPA Blue Aqua',
      batch: 'B-261103-B',
      shift: 'Shift 2',
      sampel: 300,
      defect_qty: 8,
      defect_type: 'Gate Stringing (2.6%)',
      status: 'Review',
      catatan: 'Perlu penyesuaian nozzle tip temperature oleh teknisi'
    },
    {
      id: 3,
      waktu: '2026-11-02 21:10',
      downtime_ref: 'DT-092',
      varian: '24.8 GR Hypet Blue AWI',
      batch: 'B-261102-C',
      shift: 'Shift 2',
      sampel: 250,
      defect_qty: 15,
      defect_type: 'Short Shot (6.0%)',
      status: 'Hold',
      catatan: 'Produksi 15 menit pertama pasca-restart ditahan untuk sortir visual 100%'
    },
    {
      id: 4,
      waktu: '2026-10-30 11:30',
      downtime_ref: 'DT-087',
      varian: '14.5 GR',
      batch: 'B-261030-A',
      shift: 'Shift 1',
      sampel: 200,
      defect_qty: 24,
      defect_type: 'Haze / Crystallinity (12%)',
      status: 'Rejected',
      catatan: 'Preform keruh tidak memenuhi standar transparansi botol minuman'
    }
  ]);

  // Form Pencatatan Inspeksi Pasca Downtime Baru
  const [newInspection, setNewInspection] = useState({
    downtime_ref: 'DT-105',
    varian: '17.0 GR Clear',
    batch: 'B-261105-01',
    shift: 'Shift 1',
    sampel: 300,
    defect_qty: 0,
    defect_type: 'Flash',
    status: 'Passed',
    catatan: 'Hasil inspeksi visual dan pengukuran wall thickness memenuhi standar.'
  });

  const [filterVarian, setFilterVarian] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  useEffect(() => {
    const fetchDts = async () => {
      try {
        const res = await api.get('/downtime?limit=20');
        if (res.data?.success) setDowntimes(res.data.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDts();
  }, []);

  const handleSaveInspection = (e) => {
    e.preventDefault();
    const entry = {
      id: Date.now(),
      waktu: new Date().toISOString().slice(0, 16).replace('T', ' '),
      downtime_ref: newInspection.downtime_ref,
      varian: newInspection.varian,
      batch: newInspection.batch,
      shift: newInspection.shift,
      sampel: parseInt(newInspection.sampel) || 300,
      defect_qty: parseInt(newInspection.defect_qty) || 0,
      defect_type: `${newInspection.defect_type} (${((newInspection.defect_qty / newInspection.sampel) * 100).toFixed(1)}%)`,
      status: newInspection.status,
      catatan: newInspection.catatan
    };

    setInspections([entry, ...inspections]);
    alert('Inspeksi pasca-downtime berhasil didokumentasikan!');
    setSearchParams({ tab: 'history' });
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Waktu Inspeksi', 'Downtime Ref', 'Varian', 'Batch', 'Shift', 'Jumlah Sampel', 'Defect Qty', 'Defect Type', 'Status', 'Catatan QC'];
    const rows = inspections.map(i => [
      i.id,
      i.waktu,
      i.downtime_ref,
      `"${i.varian}"`,
      i.batch,
      i.shift,
      i.sampel,
      i.defect_qty,
      `"${i.defect_type}"`,
      i.status,
      `"${i.catatan.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_QC_Inspeksi_Husky7_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredHistory = inspections.filter(item => {
    if (filterVarian !== 'ALL' && item.varian !== filterVarian) return false;
    if (filterStatus !== 'ALL' && item.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* HEADER UTAMA */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div>
          <h2 className="text-xl font-black text-neutral-900 tracking-tight">QC INSPECTOR CONSOLE</h2>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 1. QUALITY OVERVIEW */}
      {/* ============================================================== */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Total Produk Diperiksa */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Total Preform OK (YTD)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-2xl font-black text-neutral-900">72,374,621</span>
                <span className="text-sm font-bold text-neutral-600">Pcs</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Produksi Januari – Juli 2026
              </span>
            </div>

            {/* Defect Quantity */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Jumlah Produk Cacat
              </span>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-2xl font-black text-[#e71b40]">792,024</span>
                <span className="text-sm font-bold text-neutral-600">Pcs Reject</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Eff. Material: 98.89%
              </span>
            </div>

            {/* Defect Rate % */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Defect Rate Rata-rata
              </span>
              <div className="flex items-baseline gap-1 mt-1.5">
                <span className="text-2xl font-black text-neutral-900">1.03%</span>
              </div>
              <div className="w-full bg-neutral-100 h-2 rounded-full mt-2 overflow-hidden">
                <div className="bg-[#83fd80] h-full rounded-full" style={{ width: '98.9%' }}></div>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Quality Rate: 98.90%
              </span>
            </div>

            {/* Hold Produksi */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Hold Produksi (Karantina)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-2xl font-black text-neutral-900">3,358,153</span>
                <span className="text-sm font-bold text-neutral-600">Pcs</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Rasio: 4.67% (Menunggu inspeksi)
              </span>
            </div>
          </div>

          {/* Banner Callout QC Pasca-Downtime */}
          <div className="bg-[#141416] text-[#fdfdff] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg border border-neutral-800">
            <div>
              <span className="text-xs text-[#83fd80] font-bold uppercase tracking-wider block mb-1">
                Standard Operating Procedure (SOP QC)
              </span>
              <h3 className="text-base sm:text-sm font-bold text-[#fdfdff]">
                Inspeksi Kualitas Wajib Dilakukan Pasca-Perbaikan Mesin Husky 7
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'form' })}
              className="w-full sm:w-auto min-h-[44px] px-5 py-3 bg-[#e71b40] hover:bg-[#be123c] text-[#fdfdff] font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-md shrink-0"
            >
              <CheckSquare size={18} />
              <span>Input Hasil Inspeksi Preform</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. DEFECT ANALYSIS (Analisis Jenis Cacat PET Preform) */}
      {/* ============================================================== */}
      {(currentTab === 'defect' || currentTab === 'defects') && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">Analisis Jenis Kecacatan (Defect) PET Preform</h3>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {DEFECT_DATA.map((d) => (
              <div key={d.jenis} className="py-4 space-y-2 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-neutral-900">{d.jenis}</h4>
                  <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    d.resiko === 'Tinggi'
                      ? 'bg-[#e71b40]/10 text-[#e71b40] border-[#e71b40]/30'
                      : d.resiko === 'Sedang'
                      ? 'bg-neutral-200 text-neutral-800 border-neutral-300'
                      : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                  }`}>
                    {d.resiko}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-600">Jumlah: <strong className="text-[#e71b40]">{d.count} Pcs</strong></span>
                  <span className="text-neutral-600">Proporsi: <strong className="text-neutral-900">{d.pct}%</strong></span>
                </div>
                <p className="text-xs text-neutral-600 bg-[#fdfdff] p-2.5 rounded-xl border border-neutral-200">
                  {d.penyebab}
                </p>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">Jenis Cacat Preform</th>
                  <th className="py-3 px-4 text-center">Jumlah Cacat (Pcs)</th>
                  <th className="py-3 px-4 text-center">Proporsi (%)</th>
                  <th className="py-3 px-4">Tingkat Risiko Mutu</th>
                  <th className="py-3 px-4">Korelasi dengan Gangguan Mesin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DEFECT_DATA.map((d) => (
                  <tr key={d.jenis} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {d.jenis}
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-[#e71b40] text-sm">
                      {d.count}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-neutral-800">
                      {d.pct}%
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        d.resiko === 'Tinggi'
                          ? 'bg-[#e71b40]/10 text-[#e71b40] border-[#e71b40]/30'
                          : d.resiko === 'Sedang'
                          ? 'bg-neutral-200 text-neutral-800 border-neutral-300'
                          : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                      }`}>
                        {d.resiko}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-600 text-[11px] max-w-sm">
                      {d.penyebab}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. QUALITY MONITORING BY PREFORM VARIANT */}
      {/* ============================================================== */}
      {currentTab === 'variants' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">Monitoring Mutu per 9 Varian PET Preform</h3>
            <p className="text-sm sm:text-xs text-neutral-500 mt-0.5">
              Data riil inspeksi, defect rate, dan quality rate mesin Injection Molding Husky 7 (Jan - Jul 2026)
            </p>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {PREFORM_VARIANTS.map((v) => (
              <div key={v.nama} className="py-4 space-y-2.5 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-neutral-900">{v.nama}</h4>
                  <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    v.defect_rate <= 1.0
                      ? 'bg-[#83fd80] text-neutral-950 border-[#83fd80]'
                      : v.defect_rate <= 2.0
                      ? 'bg-neutral-100 text-neutral-800 border-neutral-300'
                      : 'bg-[#e71b40]/10 text-[#e71b40] border-[#e71b40]/30'
                  }`}>
                    {v.defect_rate <= 1.0 ? 'Sangat Baik' : v.defect_rate <= 2.0 ? 'Terkendali' : 'Perhatian Khusus'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#fdfdff] border border-neutral-200 p-3 text-sm">
                  <div>
                    <span className="text-xs text-neutral-500 block">Total Diperiksa</span>
                    <strong className="text-neutral-900">{v.total_inspeksi.toLocaleString()} Pcs</strong>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 block">Produk Cacat</span>
                    <strong className="text-[#e71b40]">{v.defect_qty.toLocaleString()} Pcs</strong>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 block">Defect Rate</span>
                    <strong className="text-neutral-900">{v.defect_rate}%</strong>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 block">Quality Rate</span>
                    <strong className="text-neutral-900">{v.quality_rate}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">Varian PET Preform</th>
                  <th className="py-3 px-4 text-center">Total Preform Diperiksa</th>
                  <th className="py-3 px-4 text-center">Jumlah Cacat (Pcs)</th>
                  <th className="py-3 px-4 text-center">Defect Rate (%)</th>
                  <th className="py-3 px-4 text-center">Quality Rate</th>
                  <th className="py-3 px-4">Status Kepatuhan Kualitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {PREFORM_VARIANTS.map((v) => (
                  <tr key={v.nama} className="hover:bg-neutral-50 transition">
                    <td className="py-3.5 px-4 font-bold text-neutral-900">
                      {v.nama}
                    </td>
                    <td className="py-3.5 px-4 text-center font-medium text-neutral-600">
                      {v.total_inspeksi.toLocaleString()} Pcs
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-[#e71b40]">
                      {v.defect_qty.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center font-black text-sm text-neutral-900">
                      {v.defect_rate}%
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-neutral-900">
                      {v.quality_rate}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        v.defect_rate <= 1.0
                          ? 'bg-[#83fd80] text-neutral-950 border-[#83fd80]'
                          : v.defect_rate <= 2.0
                          ? 'bg-neutral-100 text-neutral-800 border-neutral-300'
                          : 'bg-[#e71b40]/10 text-[#e71b40] border-[#e71b40]/30'
                      }`}>
                        {v.defect_rate <= 1.0 ? 'Sangat Baik' : v.defect_rate <= 2.0 ? 'Terkendali' : 'Perhatian Khusus'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. POST-DOWNTIME QUALITY INSPECTION (Integrasi Downtime) */}
      {/* ============================================================== */}
      {(currentTab === 'form' || currentTab === 'inspection') && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-sm max-w-3xl mx-auto space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">Formulir Inspeksi Mutu Pasca-Downtime</h3>
          </div>

          <form onSubmit={handleSaveInspection} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  1. Referensi Tiket Downtime
                </label>
                <select
                  value={newInspection.downtime_ref}
                  onChange={(e) => setNewInspection({ ...newInspection, downtime_ref: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
                  required
                >
                  <option value="DT-105">DT-105 - 17.0 GR Clear (Baru Saja Selesai)</option>
                  <option value="DT-104">DT-104 - 9.12 GR SIPA Blue Aqua</option>
                  <option value="DT-103">DT-103 - 24.8 GR Hypet Blue AWI</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  2. Varian PET Preform
                </label>
                <select
                  value={newInspection.varian}
                  onChange={(e) => setNewInspection({ ...newInspection, varian: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
                >
                  {PREFORM_VARIANTS.map(v => (
                    <option key={v.nama} value={v.nama}>{v.nama}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  3. Batch / Lot Number
                </label>
                <input
                  type="text"
                  value={newInspection.batch}
                  onChange={(e) => setNewInspection({ ...newInspection, batch: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  4. Shift Produksi
                </label>
                <select
                  value={newInspection.shift}
                  onChange={(e) => setNewInspection({ ...newInspection, shift: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
                >
                  <option value="Shift 1">Shift 1 (07:00 - 15:00 WIB)</option>
                  <option value="Shift 2">Shift 2 (15:00 - 23:00 WIB)</option>
                  <option value="Shift 3">Shift 3 (23:00 - 07:00 WIB)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  5. Jumlah Sampel (Pcs)
                </label>
                <input
                  type="number"
                  min={50}
                  value={newInspection.sampel}
                  onChange={(e) => setNewInspection({ ...newInspection, sampel: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  6. Defect Quantity (Pcs)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newInspection.defect_qty}
                  onChange={(e) => setNewInspection({ ...newInspection, defect_qty: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-crimson-600 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  7. Jenis Cacat Dominan
                </label>
                <select
                  value={newInspection.defect_type}
                  onChange={(e) => setNewInspection({ ...newInspection, defect_type: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
                >
                  <option value="Flash">Flash / Burrs</option>
                  <option value="Short Shot">Short Shot</option>
                  <option value="Gate Stringing">Gate Stringing</option>
                  <option value="Bubble">Bubble / Moisture</option>
                  <option value="Haze">Crystallinity / Haze</option>
                  <option value="Sink Mark">Sink Mark</option>
                </select>
              </div>
            </div>

            {/* Status Keputusan QC Wajib 4 Status (3 Warna Ketat) */}
            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                8. Status Keputusan QC (Verdict)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'Passed', label: 'Passed (Lolos)', activeStyle: 'border-[#83fd80] bg-[#83fd80] text-neutral-950 font-black' },
                  { id: 'Review', label: 'Review (Uji Lanjutan)', activeStyle: 'border-neutral-900 bg-neutral-900 text-[#fdfdff] font-bold' },
                  { id: 'Hold', label: 'Hold (Tahan Sementara)', activeStyle: 'border-neutral-500 bg-neutral-200 text-neutral-900 font-bold' },
                  { id: 'Rejected', label: 'Rejected (Ditolak)', activeStyle: 'border-[#e71b40] bg-[#e71b40] text-[#fdfdff] font-black' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewInspection({ ...newInspection, status: opt.id })}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-sm sm:text-xs transition text-center ${
                      newInspection.status === opt.id
                        ? `${opt.activeStyle} shadow-sm`
                        : 'border-neutral-200 text-neutral-600 bg-neutral-50 hover:bg-neutral-100'
                    }`}
                  >
                    {opt.id}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                9. Catatan Pengesahan QC Inspector
              </label>
              <textarea
                rows={3}
                value={newInspection.catatan}
                onChange={(e) => setNewInspection({ ...newInspection, catatan: e.target.value })}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-crimson-600 focus:outline-none"
              ></textarea>
            </div>

            <div className="pt-3 flex justify-end gap-3">
              <button
                type="submit"
                className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-crimson-600 hover:bg-crimson-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-crimson-600/30 transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} />
                <span>Simpan Hasil Inspeksi QC</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. INSPECTION HISTORY & QUALITY STATUS (4 Status) */}
      {/* ============================================================== */}
      {currentTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Riwayat Hasil Pemeriksaan Kualitas Preform</h3>
              <p className="text-sm sm:text-xs text-slate-500 mt-0.5">
                Arsip hasil inspeksi pasca-downtime dengan 4 status: Passed, Review, Hold, Rejected
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-xs font-semibold"
              >
                <option value="ALL">Semua Status</option>
                <option value="Passed">Passed</option>
                <option value="Review">Review</option>
                <option value="Hold">Hold</option>
                <option value="Rejected">Rejected</option>
              </select>

              <button
                type="button"
                onClick={handleExportCSV}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm sm:text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 shrink-0"
              >
                <Download size={16} className="text-neon-300" />
                <span>Ekspor CSV</span>
              </button>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {filteredHistory.map((item) => (
              <div key={item.id} className="py-4 space-y-2.5 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#e71b40]">{item.downtime_ref}</span>
                      <span className="text-xs text-neutral-500">{item.waktu}</span>
                    </div>
                    <h4 className="text-sm font-bold text-neutral-900 mt-0.5">{item.varian}</h4>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold border shrink-0 ${
                    item.status === 'Passed'
                      ? 'bg-[#83fd80] text-neutral-950 border-[#83fd80]'
                      : item.status === 'Review'
                      ? 'bg-neutral-900 text-[#fdfdff] border-neutral-900'
                      : item.status === 'Hold'
                      ? 'bg-neutral-200 text-neutral-800 border-neutral-300'
                      : 'bg-[#e71b40] text-[#fdfdff] border-[#e71b40]'
                  }`}>
                    {item.status}
                  </span>
                </div>
                <div className="rounded-xl bg-[#fdfdff] border border-neutral-200 p-3 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">{item.batch} · {item.shift}</span>
                    <span className="font-bold text-neutral-900">{item.sampel} / <span className="text-[#e71b40]">{item.defect_qty} pcs</span></span>
                  </div>
                  <p className="font-semibold text-neutral-800">{item.defect_type}</p>
                  <p className="text-xs text-neutral-600">{item.catatan}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">Waktu Inspeksi</th>
                  <th className="py-3 px-4">Ref Downtime</th>
                  <th className="py-3 px-4">Varian PET</th>
                  <th className="py-3 px-4">Batch & Shift</th>
                  <th className="py-3 px-4 text-center">Sampel / Cacat</th>
                  <th className="py-3 px-4">Temuan Cacat</th>
                  <th className="py-3 px-4 text-center">Status Mutu</th>
                  <th className="py-3 px-4">Catatan QC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-medium text-slate-600 whitespace-nowrap">
                      {item.waktu}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-crimson-600">
                      {item.downtime_ref}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {item.varian}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <span className="font-semibold block">{item.batch}</span>
                      <span className="text-[10px] text-slate-400">{item.shift}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-slate-900">{item.sampel}</span>
                      <span className="text-slate-400"> / </span>
                      <span className="font-bold text-crimson-600">{item.defect_qty} pcs</span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {item.defect_type}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                        item.status === 'Passed'
                          ? 'bg-[#83fd80] text-neutral-950 border-[#83fd80]'
                          : item.status === 'Review'
                          ? 'bg-neutral-900 text-[#fdfdff] border-neutral-900'
                          : item.status === 'Hold'
                          ? 'bg-neutral-200 text-neutral-800 border-neutral-300'
                          : 'bg-[#e71b40] text-[#fdfdff] border-[#e71b40]'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 text-[11px] max-w-xs">
                      {item.catatan}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default QaDashboard;
