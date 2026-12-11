import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { sanitizeAlarmText } from '../utils/alarmDisplay';
import {
  RefreshCw
} from 'lucide-react';
const DowntimeCauseCharts = lazy(() => import('./DowntimeCauseCharts'));

const DashboardSPV = () => {
  const [searchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'overview';

  const [downtimeList, setDowntimeList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [amCompliance, setAmCompliance] = useState(null);
  const [pmSchedules, setPmSchedules] = useState([]);
  const [maintenanceLoading, setMaintenanceLoading] = useState(true);
  const [maintenanceError, setMaintenanceError] = useState('');
  const [causeRecords, setCauseRecords] = useState([]);
  const [causeLoading, setCauseLoading] = useState(false);
  const [causeError, setCauseError] = useState('');
  const [causeFilter, setCauseFilter] = useState({ start_date: '', end_date: '' });
  const [appliedCauseFilter, setAppliedCauseFilter] = useState({ start_date: '', end_date: '' });
  const [paretoMetric, setParetoMetric] = useState('duration');

  // 9 Varian PET Preform HK 7 Berdasarkan Data Riil Jan - Jul 2026
  const VARIANT_ANALYTICS = [
    {
      nama: '14.5 GR',
      total_jam_produksi: 1480,
      total_dt_jam: 38.75,
      frekuensi: 22,
      oee: '99.21%',
      availability: '97.41%',
      quality: '99.38%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '24.8 GR hypet Blue Aqua',
      total_jam_produksi: 420,
      total_dt_jam: 2.51,
      frekuensi: 4,
      oee: '94.57%',
      availability: '97.43%',
      quality: '99.25%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '14 GR Hypet (UI-)',
      total_jam_produksi: 610,
      total_dt_jam: 7.18,
      frekuensi: 6,
      oee: '94.27%',
      availability: '98.05%',
      quality: '99.66%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '24.8 GR hypet Clear',
      total_jam_produksi: 75,
      total_dt_jam: 0.50,
      frekuensi: 2,
      oee: '82.65%',
      availability: '96.99%',
      quality: '97.15%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '24.8 GR hypet Blue AWI',
      total_jam_produksi: 480,
      total_dt_jam: 15.06,
      frekuensi: 14,
      oee: '77.40%',
      availability: '89.87%',
      quality: '99.22%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '9.12 GR SIPA Clear',
      total_jam_produksi: 50,
      total_dt_jam: 0.16,
      frekuensi: 1,
      oee: '58.06%',
      availability: '99.62%',
      quality: '96.06%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '9.12 GR SIPA Blue Aqua',
      total_jam_produksi: 590,
      total_dt_jam: 107.30,
      frekuensi: 52,
      oee: '45.43%',
      availability: '78.63%',
      quality: '98.45%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '12.5 GR HY/HPP Clear',
      total_jam_produksi: 185,
      total_dt_jam: 14.25,
      frekuensi: 12,
      oee: '31.89%',
      availability: '89.14%',
      quality: '98.39%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    },
    {
      nama: '17.0 GR Clear (Trial Mold)',
      total_jam_produksi: 120,
      total_dt_jam: 116.40,
      frekuensi: 16,
      oee: '-1.28%',
      availability: '-22.57%',
      quality: '63.87%',
      get dt_per_jam() { return (this.total_dt_jam / this.total_jam_produksi).toFixed(3); }
    }
  ];

  // 20 Penyebab Downtime Riil HK 7 (10 Cetakan/Mold + 10 Mesin/MC + Process/PLN)
  const REAL_HK7_CAUSES = [
    // Mold Causes (Total: 103 kejadian, 170.08 jam)
    { sebab: 'Alarm Mold Sensor Not Clear', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 28, durasi_jam: 5.52 },
    { sebab: 'Alarm Part Interference', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 18, durasi_jam: 3.92 },
    { sebab: 'Alarm Coolpick Photo Eyes Not Blocked Stage 1', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 16, durasi_jam: 4.88 },
    { sebab: 'Alarm Coolpick Photo Eyes Not Blocked Stage 2', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 11, durasi_jam: 3.19 },
    { sebab: 'Alarm Tooling Plate Photo Eyes Not Clear', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 10, durasi_jam: 7.06 },
    { sebab: 'Alignment Robot, Coolpick, Cavity', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 9, durasi_jam: 6.67 },
    { sebab: 'Alarm Lost Clamp Tonnage', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 5, durasi_jam: 2.41 },
    { sebab: 'Baut Stopper Ejector Patah', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 2, durasi_jam: 26.00 },
    { sebab: 'Cleaning EOAT', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 2, durasi_jam: 2.17 },
    { sebab: 'Perbaikan Vacuum Robot', kategori: 'Unplanned', kelompok: 'Mold', frekuensi: 2, durasi_jam: 7.82 },
    // Machine Causes (Total: 26 kejadian, 110.87 jam)
    { sebab: 'Alignment Coolpick', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 5, durasi_jam: 101.00 },
    { sebab: 'Perbaikan Konveyor Macet', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 6, durasi_jam: 0.48 },
    { sebab: 'Perbaikan Konveyor Luar Mesin', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 4, durasi_jam: 3.02 },
    { sebab: 'Perbaikan Rantai Konveyor', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 2, durasi_jam: 3.24 },
    { sebab: 'Alarm Robot in Mold Area', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 2, durasi_jam: 1.16 },
    { sebab: 'Alarm Dirty Oil Filter', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 2, durasi_jam: 0.33 },
    { sebab: 'Alarm Tooling Plate Software / Travel', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 2, durasi_jam: 0.90 },
    { sebab: 'Alarm Tooling Plate Drive Fault', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 1, durasi_jam: 0.16 },
    { sebab: 'Alarm DC Bus or Drive Power', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 1, durasi_jam: 1.00 },
    { sebab: 'Ganti Filter Oli Hidrolik', kategori: 'Unplanned', kelompok: 'M/C', frekuensi: 1, durasi_jam: 0.66 },
    // Process & Force Majeure
    { sebab: 'Ketidakstabilan Suhu & Tekanan Injeksi', kategori: 'Unplanned', kelompok: 'Process', frekuensi: 3, durasi_jam: 6.00 },
    { sebab: 'Pemadaman Listrik Terencana (Force Majeure)', kategori: 'Planned', kelompok: 'Force Majeure', frekuensi: 2, durasi_jam: 7.58 }
  ];

  // Data Antar Shift Berdasarkan Karakteristik Operasional HK 7
  const SHIFT_ANALYTICS = [
    {
      shift: 'Shift 1 (07:00 - 15:00 WIB)',
      durasi_efektif_jam: 7.4,
      total_dt_menit: 46,
      frekuensi_gangguan: 3,
      top_cause: 'Alarm Mold Sensor Not Clear & Pembersihan Optik',
      varian_utama: '14.5 GR, 24.8 GR hypet Blue Aqua'
    },
    {
      shift: 'Shift 2 (15:00 - 23:00 WIB)',
      durasi_efektif_jam: 7.2,
      total_dt_menit: 58,
      frekuensi_gangguan: 5,
      top_cause: 'Alarm Part Interference & Coolpick Photo Eyes',
      varian_utama: '14 GR Hypet (UI-), 24.8 GR hypet Blue AWI'
    },
    {
      shift: 'Shift 3 (23:00 - 07:00 WIB)',
      durasi_efektif_jam: 7.6,
      total_dt_menit: 32,
      frekuensi_gangguan: 2,
      top_cause: 'Perbaikan Konveyor Macet & Tooling Plate Sensor',
      varian_utama: '9.12 GR SIPA Blue Aqua'
    }
  ];

  const fetchDowntimes = async () => {
    try {
      const res = await api.get('/downtime?limit=50');
      if (res.data?.success) {
        setDowntimeList(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMaintenanceData = async () => {
    setMaintenanceLoading(true);
    setMaintenanceError('');
    try {
      const [complianceResponse, scheduleResponse] = await Promise.all([
        api.get('/maintenance/am/compliance'),
        api.get('/maintenance/pm/jadwal')
      ]);
      setAmCompliance(complianceResponse.data?.data || null);
      setPmSchedules(scheduleResponse.data?.data || []);
    } catch (error) {
      setMaintenanceError(error.response?.data?.message || 'Gagal memuat monitoring AM/PM.');
    } finally {
      setMaintenanceLoading(false);
    }
  };

  const fetchCauseData = useCallback(async () => {
    setCauseLoading(true);
    setCauseError('');
    setCauseRecords([]);
    try {
      const params = { limit: 100, page: 1 };
      if (appliedCauseFilter.start_date) {
        params.start_date = new Date(`${appliedCauseFilter.start_date}T00:00:00.000+07:00`).toISOString();
      }
      if (appliedCauseFilter.end_date) {
        params.end_date = new Date(`${appliedCauseFilter.end_date}T23:59:59.999+07:00`).toISOString();
      }

      const firstResponse = await api.get('/downtime', { params });
      if (!firstResponse.data?.success) {
        throw new Error(firstResponse.data?.message || 'Gagal mengambil data downtime.');
      }
      const records = [...(firstResponse.data.data || [])];
      const totalPages = firstResponse.data.pagination?.totalPages || 1;
      for (let page = 2; page <= totalPages; page += 1) {
        const pageResponse = await api.get('/downtime', {
          params: { ...params, page }
        });
        if (!pageResponse.data?.success) {
          throw new Error(pageResponse.data?.message || `Gagal mengambil halaman ${page} data downtime.`);
        }
        records.push(...(pageResponse.data.data || []));
      }
      setCauseRecords(records);
    } catch (error) {
      setCauseError(error.response?.data?.message || error.message || 'Gagal memuat analisis penyebab downtime.');
    } finally {
      setCauseLoading(false);
    }
  }, [appliedCauseFilter]);

  useEffect(() => {
    fetchDowntimes();
    fetchMaintenanceData();
  }, []);

  useEffect(() => {
    if (currentTab === 'cause') fetchCauseData();
  }, [currentTab, fetchCauseData]);

  const causeData = useMemo(() => {
    if (causeRecords.length === 0 && !appliedCauseFilter.start_date && !appliedCauseFilter.end_date) {
      return REAL_HK7_CAUSES;
    }
    const grouped = new Map();
    causeRecords.forEach(record => {
      const kategori = record.kategori?.tipe;
      if (!['Planned', 'Unplanned'].includes(kategori)) return;
      const sebab = sanitizeAlarmText(
        record.penyebab || record.alarm?.nama_alarm || record.kategori?.nama || 'Gangguan tidak terklasifikasi'
      ).replace(/^\[Shift [123]\]\s*/i, '').trim();
      const key = `${kategori}:${sebab}`;
      const current = grouped.get(key) || { sebab, kategori, frekuensi: 0, durasi_jam: 0 };
      const hasStoredDuration = record.durasi_menit !== null && record.durasi_menit !== undefined &&
        Number.isFinite(Number(record.durasi_menit));
      const startTime = record.waktu_mulai ? new Date(record.waktu_mulai).getTime() : Date.now();
      const endTime = record.waktu_selesai ? new Date(record.waktu_selesai).getTime() : Date.now();
      const durationMinutes = hasStoredDuration
        ? Number(record.durasi_menit)
        : Math.max(0, (endTime - startTime) / 60000);

      current.frekuensi += 1;
      current.durasi_jam += durationMinutes / 60;
      grouped.set(key, current);
    });
    return Array.from(grouped.values());
  }, [causeRecords, appliedCauseFilter]);

  const tableCauseData = useMemo(
    () => [...causeData].sort((left, right) => right.durasi_jam - left.durasi_jam),
    [causeData]
  );

  const paretoData = useMemo(() => {
    const metricKey = paretoMetric === 'duration' ? 'durasi_jam' : 'frekuensi';
    const sorted = [...causeData].sort((left, right) => right[metricKey] - left[metricKey]);
    const total = sorted.reduce((sum, item) => sum + item[metricKey], 0);
    let cumulative = 0;
    return sorted.map(item => {
      cumulative += item[metricKey];
      return {
        ...item,
        label: item.sebab,
        metricValue: item[metricKey],
        cumulativePercent: total > 0 ? (cumulative / total) * 100 : 0
      };
    });
  }, [causeData, paretoMetric]);

  const classificationData = useMemo(() => {
    const totals = causeData.reduce((result, item) => {
      result[item.kategori] = (result[item.kategori] || 0) + item.durasi_jam;
      return result;
    }, { Planned: 0, Unplanned: 0 });
    const total = totals.Planned + totals.Unplanned;
    return [
      { name: 'Unplanned', value: totals.Unplanned, percentage: total ? (totals.Unplanned / total) * 100 : 0, color: '#e71b40' },
      { name: 'Planned', value: totals.Planned, percentage: total ? (totals.Planned / total) * 100 : 0, color: '#94a3b8' }
    ];
  }, [causeData]);

  const totalCauseHours = classificationData.reduce((sum, item) => sum + item.value, 0);

  const applyCauseFilter = event => {
    event.preventDefault();
    if (causeFilter.start_date && causeFilter.end_date && causeFilter.start_date > causeFilter.end_date) {
      setCauseError('Tanggal mulai tidak boleh lebih besar dari tanggal akhir.');
      return;
    }
    setCauseError('');
    setAppliedCauseFilter({ ...causeFilter });
  };

  const totalDowntimeHours = 302.11;
  const totalIncidents = 129;
  const completedPMSchedules = pmSchedules.filter(schedule => schedule.status === 'Selesai').length;
  const openPMSchedules = pmSchedules.filter(schedule => schedule.status !== 'Selesai').length;
  const overduePMSchedules = pmSchedules.filter(schedule => schedule.status === 'Terlambat').length;
  const upcomingPMSchedules = pmSchedules
    .filter(schedule => schedule.status !== 'Selesai')
    .slice(0, 8);

  const MONTHLY_HK7_DATA = [
    { bulan: 'Jan', output_ok: '13.36M', hold_pcs: '402K', reject_pcs: '93K', dt_jam: 42.3, height_pct: 36, hold_pct: '3.02%' },
    { bulan: 'Feb', output_ok: '2.97M', hold_pcs: '737K', reject_pcs: '385K', dt_jam: 118.5, height_pct: 100, hold_pct: '21.77%' },
    { bulan: 'Mar', output_ok: '8.40M', hold_pcs: '84K', reject_pcs: '43K', dt_jam: 26.4, height_pct: 22, hold_pct: '0.99%' },
    { bulan: 'Apr', output_ok: '9.91M', hold_pcs: '195K', reject_pcs: '80K', dt_jam: 31.2, height_pct: 26, hold_pct: '1.98%' },
    { bulan: 'Mei', output_ok: '14.80M', hold_pcs: '1.35M', reject_pcs: '94K', dt_jam: 35.8, height_pct: 30, hold_pct: '9.48%' },
    { bulan: 'Jun', output_ok: '9.89M', hold_pcs: '323K', reject_pcs: '46K', dt_jam: 28.2, height_pct: 24, hold_pct: '3.34%' },
    { bulan: 'Jul', output_ok: '13.05M', hold_pcs: '263K', reject_pcs: '51K', dt_jam: 19.7, height_pct: 17, hold_pct: '2.05%' }
  ];

  return (
    <div className="space-y-6 font-sans">
      {/* ============================================================== */}
      {/* 1. PRODUCTION OVERVIEW (Tanpa Availability & Tanpa MTTR) */}
      {/* ============================================================== */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Total Downtime */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Total Downtime (Jan - Jul)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-2xl font-black text-[#e71b40]">{totalDowntimeHours}</span>
                <span className="text-sm font-bold text-neutral-600">Jam</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Unplanned: 294.53 Jam · Force Majeure: 7.58 Jam
              </span>
            </div>

            {/* Downtime Frequency */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Downtime Frequency
              </span>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-2xl font-black text-neutral-900">{totalIncidents}</span>
                <span className="text-sm font-bold text-neutral-600">Kejadian</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Mold: 103x (79.8%) · Machine: 26x (20.2%)
              </span>
            </div>

            {/* Output Produksi HK 7 */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Output Produksi OK (YTD)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-2xl font-black text-neutral-900">72.37M</span>
                <span className="text-sm font-bold text-neutral-600">Pcs</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Capaian Juli: 106.99% (13.05M vs Target 12.20M)
              </span>
            </div>

            {/* Reject & Hold Rate */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                Reject & Hold Rate
              </span>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-2xl font-black text-[#e71b40]">1.03%</span>
                <span className="text-sm font-bold text-neutral-600">Reject</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                Hold Produksi: 4.67% (3.36M Pcs) · Eff: 98.89%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">Tingkat Kepatuhan AM</span>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-black text-[#e71b40]">
                  {maintenanceLoading || maintenanceError ? '—' : `${amCompliance?.complianceRate ?? 0}%`}
                </span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                {amCompliance ? `${amCompliance.startDate} – ${amCompliance.endDate}` : '7 hari terakhir'}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">Status Realisasi PM</span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-[#e71b40]">{maintenanceLoading || maintenanceError ? '—' : completedPMSchedules}</span>
                <span className="text-sm font-bold text-neutral-600">selesai</span>
              </div>
              <span className="mt-1.5 block text-xs text-neutral-500">
                {maintenanceLoading ? 'Memuat jadwal...' : maintenanceError ? 'Data maintenance tidak tersedia' : `${openPMSchedules} belum selesai · ${overduePMSchedules} terlambat`}
              </span>
            </div>
          </div>
          {maintenanceError && <p className="text-sm sm:text-xs font-semibold text-[#e71b40]">{maintenanceError}</p>}

          {/* Tren Downtime & Output Bulanan */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-sm font-bold text-neutral-900">Tren Durasi Downtime & Output per Bulan (Januari - Juli 2026)</h3>
                <p className="text-xs text-neutral-500 mt-0.5">Lonjakan Februari akibat alignment coolpick mayor (101 jam), tren membaik stabil di Juli (19.7 jam)</p>
              </div>
              <span className="self-start sm:self-auto text-xs font-bold text-[#e71b40] bg-[#fdfdff] px-3 py-1.5 rounded-xl border border-[#e71b40] shrink-0">
                Feb: 118.5 Jam ➔ Juli: 19.7 Jam
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-3 pt-6 items-end h-52 border-b border-neutral-200 pb-3">
              {MONTHLY_HK7_DATA.map((item) => (
                <div key={item.bulan} className="flex flex-col items-center gap-1 h-full justify-end group min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-bold text-neutral-700 sm:opacity-0 sm:group-hover:opacity-100 transition whitespace-nowrap">
                    {item.dt_jam}j
                  </span>
                  <div
                    className="w-full bg-[#e71b40] hover:bg-[#be123c] rounded-t-lg sm:rounded-t-xl transition-all shadow-sm"
                    style={{ height: `${item.height_pct}%` }}
                    title={`${item.bulan}: ${item.dt_jam} Jam DT | Output: ${item.output_ok} Pcs | Hold: ${item.hold_pct}`}
                  ></div>
                  <span className="text-xs font-bold text-neutral-800">{item.bulan}</span>
                  <span className="hidden sm:inline text-[10px] font-semibold text-neutral-500">{item.output_ok}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. DOWNTIME ANALYSIS BY CAUSE */}
      {/* ============================================================== */}
      {currentTab === 'cause' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-neutral-900">Analisis Penyebab Downtime</h2>
                <p className="mt-1 text-sm sm:text-xs text-neutral-500">
                  Grafik dan tabel mengikuti himpunan data downtime serta filter periode yang sama.
                </p>
              </div>
              <form onSubmit={applyCauseFilter} className="grid grid-cols-1 sm:flex sm:flex-wrap items-end gap-3 sm:gap-2 w-full lg:w-auto">
                <label className="text-xs font-bold text-neutral-600 block">
                  Dari tanggal
                  <input
                    type="date"
                    value={causeFilter.start_date}
                    onChange={event => setCauseFilter(current => ({ ...current, start_date: event.target.value }))}
                    className="mt-1 block w-full min-h-[44px] sm:min-h-[38px] rounded-xl sm:rounded-lg border border-neutral-200 bg-[#fdfdff] px-3 py-2 text-sm sm:text-xs font-normal text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
                  />
                </label>
                <label className="text-xs font-bold text-neutral-600 block">
                  Sampai tanggal
                  <input
                    type="date"
                    value={causeFilter.end_date}
                    onChange={event => setCauseFilter(current => ({ ...current, end_date: event.target.value }))}
                    className="mt-1 block w-full min-h-[44px] sm:min-h-[38px] rounded-xl sm:rounded-lg border border-neutral-200 bg-[#fdfdff] px-3 py-2 text-sm sm:text-xs font-normal text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={causeLoading}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-lg bg-[#e71b40] px-4 py-2 text-sm sm:text-xs font-bold text-white transition hover:bg-[#be123c] disabled:opacity-50"
                >
                  <RefreshCw size={14} className={causeLoading ? 'animate-spin' : ''} />
                  Terapkan
                </button>
              </form>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-neutral-500">
                Periode: {appliedCauseFilter.start_date || 'Seluruh riwayat'}{appliedCauseFilter.end_date ? ` – ${appliedCauseFilter.end_date}` : ''}
              </p>
              {causeError && (
                <p role="alert" className="text-sm sm:text-xs font-semibold text-[#e71b40]">{causeError}</p>
              )}
            </div>
          </section>

          <Suspense fallback={<div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-400">Memuat visualisasi...</div>}>
            <DowntimeCauseCharts
              causeLoading={causeLoading}
              causeData={causeData}
              paretoData={paretoData}
              classificationData={classificationData}
              totalCauseHours={totalCauseHours}
              paretoMetric={paretoMetric}
              setParetoMetric={setParetoMetric}
            />
          </Suspense>

          <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 p-4 sm:p-5">
              <div>
                <h3 className="text-base sm:text-sm font-bold text-neutral-900">Analisis Penyebab Downtime</h3>
                <p className="mt-1 text-xs text-neutral-500">
                  {tableCauseData.length} penyebab · {causeRecords.length} laporan downtime
                </p>
              </div>
              <span className="text-xs text-neutral-500">
                {appliedCauseFilter.start_date || appliedCauseFilter.end_date
                  ? `${appliedCauseFilter.start_date || 'Awal'} – ${appliedCauseFilter.end_date || 'Terbaru'}`
                  : 'Seluruh riwayat'}
              </span>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-neutral-100">
              {causeLoading ? (
                <div className="px-4 py-10 text-center text-sm text-neutral-400">Memuat data sesuai filter...</div>
              ) : tableCauseData.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-neutral-400">Tidak ada data downtime pada periode terpilih.</div>
              ) : tableCauseData.map(item => (
                <div key={`${item.kategori}-${item.sebab}`} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-neutral-900">{item.sebab}</p>
                    <span className={`shrink-0 rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                      item.kategori === 'Unplanned'
                        ? 'bg-[#e71b40]/10 text-[#e71b40]'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {item.kategori}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm pt-1">
                    <span className="text-neutral-600">Frekuensi: <strong className="text-neutral-900">{item.frekuensi}x</strong></span>
                    <span className="text-neutral-600">Durasi: <strong className="text-[#e71b40]">{item.durasi_jam.toFixed(2)} Jam</strong></span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-neutral-600 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Penyebab Gangguan</th>
                    <th className="px-4 py-3">Klasifikasi</th>
                    <th className="px-4 py-3 text-center">Frekuensi (Kali)</th>
                    <th className="px-4 py-3 text-center">Total Durasi (Jam)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {causeLoading ? (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-neutral-400">Memuat data sesuai filter...</td></tr>
                  ) : tableCauseData.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-neutral-400">Tidak ada data downtime pada periode terpilih.</td></tr>
                  ) : tableCauseData.map(item => (
                    <tr key={`${item.kategori}-${item.sebab}`} className="transition hover:bg-neutral-50">
                      <td className="max-w-sm px-4 py-3.5 font-bold text-neutral-900">{item.sebab}</td>
                      <td className="px-4 py-3.5">
                        <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          item.kategori === 'Unplanned'
                            ? 'bg-[#e71b40]/10 text-[#e71b40]'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {item.kategori}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="text-sm font-extrabold text-neutral-900">{item.frekuensi}</span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="text-sm font-extrabold text-[#e71b40]">{item.durasi_jam.toFixed(2)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. DOWNTIME ANALYSIS BY PRODUCT VARIANT */}
      {/* ============================================================== */}
      {currentTab === 'variant' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">
              Analisis Downtime per 9 Varian PET Preform
            </h3>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {VARIANT_ANALYTICS.map((v) => (
              <div key={v.nama} className="py-4 space-y-2.5 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-neutral-900">{v.nama}</h4>
                  <span className="shrink-0 rounded-lg bg-[#e71b40]/10 px-2.5 py-1 text-xs font-black text-[#e71b40]">
                    {v.dt_per_jam} Jam/Jam
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#fdfdff] border border-neutral-200 p-3 text-sm">
                  <div>
                    <span className="text-xs text-neutral-500 block">Jam Produksi</span>
                    <strong className="text-neutral-900">{v.total_jam_produksi.toLocaleString()} Jam</strong>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 block">Total DT (Frekuensi)</span>
                    <strong className="text-[#e71b40]">{v.total_dt_jam} Jam ({v.frekuensi}x)</strong>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 block">OEE HK 7</span>
                    <strong className="text-neutral-900">{v.oee}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 block">Quality Rate</span>
                    <strong className="text-neutral-900">{v.quality}</strong>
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
                  <th className="py-3 px-4 text-center">Jam Produksi</th>
                  <th className="py-3 px-4 text-center">Total DT (Jam)</th>
                  <th className="py-3 px-4 text-center">Frekuensi</th>
                  <th className="py-3 px-4 text-center">OEE HK 7</th>
                  <th className="py-3 px-4 text-center">Quality Rate</th>
                  <th className="py-3 px-4 text-center bg-neutral-100 text-neutral-900">
                    DT per Jam Produksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {VARIANT_ANALYTICS.map((v) => (
                  <tr key={v.nama} className="hover:bg-neutral-50 transition">
                    <td className="py-3.5 px-4 font-bold text-neutral-900">
                      {v.nama}
                    </td>
                    <td className="py-3.5 px-4 text-center font-medium text-neutral-600">
                      {v.total_jam_produksi.toLocaleString()} Jam
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-[#e71b40]">
                      {v.total_dt_jam} Jam
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-neutral-800">
                      {v.frekuensi}x
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-neutral-900">
                      {v.oee}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-neutral-700">
                      {v.quality}
                    </td>
                    <td className="py-3.5 px-4 text-center font-black text-xs text-[#e71b40]">
                      {v.dt_per_jam} Jam/Jam
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. PRODUCTION PERFORMANCE BY SHIFT (Tanpa Availability) */}
      {/* ============================================================== */}
      {currentTab === 'shift' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">Performa Produksi Antar Shift</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {SHIFT_ANALYTICS.map((s) => (
              <div key={s.shift} className="bg-[#fdfdff] rounded-2xl p-4 sm:p-5 border border-neutral-200 space-y-3">
                <div className="border-b border-neutral-200 pb-2">
                  <h4 className="text-sm font-bold text-neutral-900">{s.shift}</h4>
                </div>

                <div className="space-y-2 text-sm sm:text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-500">Durasi Kerja Efektif:</span>
                    <strong className="text-neutral-800">{s.durasi_efektif_jam} Jam</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-500">Total Downtime:</span>
                    <strong className="text-[#e71b40]">{s.total_dt_menit} Menit ({s.frekuensi_gangguan}x)</strong>
                  </div>
                  <div className="pt-2 border-t border-neutral-200">
                    <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                      Penyebab Utama:
                    </span>
                    <p className="text-sm sm:text-xs font-semibold text-neutral-800 mt-0.5">{s.top_cause}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                      Varian Dominan:
                    </span>
                    <p className="text-sm sm:text-xs text-neutral-600 mt-0.5">{s.varian_utama}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. DOWNTIME & FOLLOW-UP MONITORING */}
      {/* ============================================================== */}
      {currentTab === 'monitoring' && (
        <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4 flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-neutral-900">Pemantauan Status Tindak Lanjut Gangguan</h3>
            <button
              type="button"
              onClick={fetchDowntimes}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-500 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition shrink-0"
              title="Refresh Tiket"
              aria-label="Refresh Tiket"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {downtimeList.slice(0, 15).map((dt) => {
              const isComplete = Boolean(dt.waktu_selesai) ||
                ['Verifikasi', 'Ditutup'].includes(dt.penanganan?.status);
              const status = isComplete ? 'Selesai' : 'Dalam Perbaikan';
              return (
                <div key={dt.id} className="py-4 space-y-2 first:pt-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#e71b40]">#{dt.id}</span>
                        <span className="text-xs text-neutral-500">
                          {new Date(dt.waktu_mulai).toLocaleTimeString('id-ID')} WIB
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-neutral-900 mt-0.5">
                        {dt.varian?.nama_varian || '17.0 GR Clear'}
                      </h4>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${
                      isComplete
                        ? 'bg-[#83fd80] text-black border-[#83fd80]'
                        : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                    }`}>
                      {isComplete && <span className="mr-1">✓</span>}
                      {status}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-800 bg-[#fdfdff] p-2.5 rounded-xl border border-neutral-200">
                    {sanitizeAlarmText(dt.penyebab || 'Alarm mold sensor')}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">ID Tiket</th>
                  <th className="py-3 px-4">Waktu Mulai</th>
                  <th className="py-3 px-4">Varian PET</th>
                  <th className="py-3 px-4">Deskripsi Gangguan</th>
                  <th className="py-3 px-4">Status Penanganan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {downtimeList.slice(0, 15).map((dt) => {
                  const isComplete = Boolean(dt.waktu_selesai) ||
                    ['Verifikasi', 'Ditutup'].includes(dt.penanganan?.status);
                  const status = isComplete ? 'Selesai' : 'Dalam Perbaikan';
                  return (
                    <tr key={dt.id} className="hover:bg-neutral-50 transition">
                      <td className="py-3.5 px-4 font-bold text-[#e71b40]">
                        #{dt.id}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-600 whitespace-nowrap">
                        {new Date(dt.waktu_mulai).toLocaleTimeString('id-ID')} WIB
                      </td>
                      <td className="py-3.5 px-4 font-bold text-neutral-900">
                        {dt.varian?.nama_varian || '17.0 GR Clear'}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-800 max-w-xs truncate">
                        {sanitizeAlarmText(dt.penyebab || 'Alarm mold sensor')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          isComplete
                            ? 'bg-[#83fd80] text-black border-[#83fd80]'
                            : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                        }`}>
                          {isComplete && <span className="mr-1">✓</span>}
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-sm font-bold text-neutral-900">Kepatuhan AM per Shift</h3>
                <p className="mt-1 text-xs text-neutral-500">
                  {amCompliance ? `${amCompliance.startDate} – ${amCompliance.endDate}` : '7 hari terakhir'}
                </p>
              </div>
              <button
                type="button"
                onClick={fetchMaintenanceData}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 shrink-0"
                aria-label="Muat ulang monitoring maintenance"
              >
                <RefreshCw size={18} />
              </button>
            </div>
            {maintenanceError && <p className="mb-3 text-sm font-semibold text-[#e71b40]">{maintenanceError}</p>}
            <div className="space-y-3">
              {(amCompliance?.shifts || []).map(shift => (
                <div key={shift.shift}>
                  <div className="mb-1 flex items-center justify-between text-sm sm:text-xs">
                    <span className="font-bold text-neutral-700">{shift.shift}</span>
                    <span className="font-extrabold text-[#e71b40]">{shift.complianceRate}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                    <div className="h-full rounded-full bg-[#83fd80]" style={{ width: `${shift.complianceRate}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {shift.completedDays} dari {shift.expectedDays} checklist harian
                  </p>
                </div>
              ))}
              {!maintenanceLoading && !amCompliance?.shifts?.length && (
                <p className="py-4 text-center text-sm text-neutral-400">Data compliance AM belum tersedia.</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base sm:text-sm font-bold text-neutral-900">Jadwal PM Mendatang</h3>
              <p className="mt-1 text-xs text-neutral-500">Jadwal aktif yang perlu diselaraskan dengan rencana produksi.</p>
            </div>
            {maintenanceLoading ? (
              <p className="py-6 text-center text-sm text-neutral-400">Memuat jadwal PM...</p>
            ) : upcomingPMSchedules.length === 0 ? (
              <p className="py-6 text-center text-sm text-neutral-400">Tidak ada jadwal PM yang menunggu pelaksanaan.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm sm:text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase tracking-wider">
                    <tr><th className="px-3 py-2.5">Komponen</th><th className="px-3 py-2.5">Tanggal</th><th className="px-3 py-2.5">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {upcomingPMSchedules.map(schedule => (
                      <tr key={schedule.id}>
                        <td className="px-3 py-3 font-semibold text-neutral-800">{schedule.komponen}</td>
                        <td className="px-3 py-3 whitespace-nowrap text-neutral-600">{String(schedule.tanggal_rencana).slice(0, 10)}</td>
                        <td className="px-3 py-3">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                            schedule.status === 'Terlambat'
                              ? 'border-[#e71b40]/30 bg-[#e71b40]/10 text-[#e71b40]'
                              : schedule.status === 'Jatuh Tempo'
                                ? 'border-neutral-400 bg-neutral-200 text-neutral-900'
                                : 'border-neutral-200 bg-neutral-100 text-neutral-700'
                          }`}>{schedule.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
        </div>
      )}
    </div>
  );
};

export default DashboardSPV;
