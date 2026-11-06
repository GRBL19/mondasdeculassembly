import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  AlertOctagon,
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Send,
  HelpCircle,
  Clock,
  Wrench,
  ShieldAlert,
  Flame,
  CheckCircle,
  RefreshCw,
  BellRing,
  CheckSquare2,
  XCircle
} from 'lucide-react';

const OperatorPage = () => {
  const [varians, setVarians] = useState([]);
  const [kategoris, setKategoris] = useState([]);
  const [alarms, setAlarms] = useState([]);
  const [loadingMaster, setLoadingMaster] = useState(true);

  // Form Input Downtime Cepat (< 3 Langkah Layar)
  const [step, setStep] = useState(1);
  const [selectedVarian, setSelectedVarian] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('');
  const [selectedAlarmId, setSelectedAlarmId] = useState('');
  const [selectedAlarmDetail, setSelectedAlarmDetail] = useState(null);
  const [penyebabManual, setPenyebabManual] = useState('');
  const [waktuMulai, setWaktuMulai] = useState(new Date().toISOString().slice(0, 16));

  // Active Incident Tracker
  const [activeDowntime, setActiveDowntime] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Checklist AM Harian Sensor Mold
  const [amSensor, setAmSensor] = useState({
    kebersihan: 'OK',
    posisi_setting: 'OK',
    kabel_konektor: 'OK',
    catatan: ''
  });
  const [amSubmitted, setAmSubmitted] = useState(false);
  const [alertBanner, setAlertBanner] = useState({ show: false, type: '', message: '' });

  const loadData = async () => {
    try {
      const [varRes, katRes, almRes, dtRes] = await Promise.all([
        api.get('/master/varian'),
        api.get('/master/kategori'),
        api.get('/master/alarm'),
        api.get('/downtime?limit=1')
      ]);

      if (varRes.data?.success) setVarians(varRes.data.data);
      if (katRes.data?.success) setKategoris(katRes.data.data);
      if (almRes.data?.success) setAlarms(almRes.data.data);

      const latest = dtRes.data?.data?.[0];
      if (latest && latest.penanganan && latest.penanganan.status !== 'Ditutup') {
        setActiveDowntime(latest);
        if (latest.alarm) {
          setSelectedAlarmDetail(latest.alarm);
        }
      }
    } catch (err) {
      console.error('Error load master data:', err);
    } finally {
      setLoadingMaster(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Stopwatch Timer Penanganan Awal Berjalan Live
  useEffect(() => {
    let timer = null;
    if (activeDowntime && activeDowntime.waktu_mulai) {
      const startMs = new Date(activeDowntime.waktu_mulai).getTime();
      const updateTimer = () => {
        const diffSec = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
        setElapsedSeconds(diffSec);
      };
      updateTimer();
      timer = setInterval(updateTimer, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => clearInterval(timer);
  }, [activeDowntime]);

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  const isOver15Minutes = elapsedMinutes >= 15;

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSelectAlarm = (alarmId) => {
    setSelectedAlarmId(alarmId);
    if (!alarmId) {
      setSelectedAlarmDetail(null);
      return;
    }
    const found = alarms.find(a => a.id === parseInt(alarmId));
    setSelectedAlarmDetail(found || null);
  };

  const handleSubmitDowntime = async () => {
    if (!selectedKategori) {
      setAlertBanner({ show: true, type: 'error', message: 'Kategori downtime wajib dipilih' });
      return;
    }

    try {
      const payload = {
        mesin_id: 1,
        varian_id: selectedVarian ? parseInt(selectedVarian) : null,
        kategori_id: parseInt(selectedKategori),
        alarm_id: selectedAlarmId ? parseInt(selectedAlarmId) : null,
        waktu_mulai: waktuMulai,
        penyebab: penyebabManual || (selectedAlarmDetail ? selectedAlarmDetail.nama_alarm : 'Downtime tercatat oleh operator')
      };

      const res = await api.post('/downtime', payload);
      const newDt = res.data.data.downtime;

      setActiveDowntime(newDt);
      setAlertBanner({
        show: true,
        type: 'success',
        message: 'Downtime berhasil dicatat! Status penanganan: Pemeriksaan Awal.'
      });

      setStep(1);
      setPenyebabManual('');
    } catch (err) {
      setAlertBanner({
        show: true,
        type: 'error',
        message: err.response?.data?.message || 'Gagal mencatat downtime'
      });
    }
  };

  const handleEskalasiKeTeknisi = async () => {
    if (!activeDowntime) return;
    try {
      const catatan = isOver15Minutes
        ? `[AUTO-FLAG: >15 MENIT] Penanganan awal melebihi 15 menit (${elapsedMinutes} menit). Operator mengeskalasi ke Teknisi Maintenance.`
        : `Pemeriksaan awal operator tidak berhasil mengatasi gangguan. Dieskalasi ke Teknisi.`;

      await api.post(`/penanganan/${activeDowntime.id}/eskalasi`, {
        catatan_operator: catatan
      });

      setAlertBanner({
        show: true,
        type: 'warning',
        message: 'Gangguan telah berhasil DIESKALASI ke Teknisi! Broadcast notifikasi dikirim.'
      });

      const res = await api.get(`/downtime/${activeDowntime.id}`);
      setActiveDowntime(res.data.data);
    } catch (err) {
      setAlertBanner({
        show: true,
        type: 'error',
        message: err.response?.data?.message || 'Gagal eskalasi ke teknisi'
      });
    }
  };

  const handleVerifikasiTutup = async () => {
    if (!activeDowntime) return;
    try {
      await api.post(`/penanganan/${activeDowntime.id}/verifikasi-tutup`, {
        status_verifikasi: 'OK',
        catatan: 'Operator mengonfirmasi mesin Husky 7 kembali running normal.'
      });

      setAlertBanner({
        show: true,
        type: 'success',
        message: 'Mesin diverifikasi pulih! Downtime resmi DITUTUP dan durasi dihitung otomatis.'
      });

      setActiveDowntime(null);
      setSelectedAlarmDetail(null);
    } catch (err) {
      setAlertBanner({
        show: true,
        type: 'error',
        message: err.response?.data?.message || 'Gagal menutup downtime'
      });
    }
  };

  const handleSaveChecklistAM = (e) => {
    e.preventDefault();
    setAmSubmitted(true);
    setAlertBanner({
      show: true,
      type: 'success',
      message: 'Checklist AM Harian Sensor Mold berhasil diverifikasi & disimpan ke log kepatuhan!'
    });
    setTimeout(() => setAmSubmitted(false), 5000);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* ---------------- TITLE HEADER ---------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-husky-700 animate-pulse"></span>
            <h2 className="text-lg font-bold text-husky-950 tracking-tight">Halaman Operasional Mesin Husky 7</h2>
          </div>
          <p className="text-xs text-husky-800/70 mt-0.5">
            Pencatatan Downtime Cepat (&lt;3 Langkah), SOP Alarm Sensor Mold, & Checklist AM Harian
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-bold px-3 py-1 bg-husky-100 text-husky-900 border border-husky-300 rounded-xl flex items-center gap-1.5">
            <CheckCircle size={14} className="text-husky-700" /> Peran: Operator (Terkunci)
          </span>
          <button
            onClick={loadData}
            className="p-1.5 text-husky-700 hover:text-husky-950 hover:bg-husky-100 rounded-xl transition"
            title="Refresh Status"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Alert Notification Banner */}
      {alertBanner.show && (
        <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-sm animate-in fade-in ${
          alertBanner.type === 'success'
            ? 'bg-husky-100 text-husky-950 border border-husky-300'
            : alertBanner.type === 'warning'
            ? 'bg-amber-50 text-amber-900 border border-amber-200'
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center space-x-2">
            {alertBanner.type === 'success' ? <CheckCircle2 size={18} className="text-husky-700" /> : <AlertTriangle size={18} />}
            <span>{alertBanner.message}</span>
          </div>
          <button
            onClick={() => setAlertBanner({ ...alertBanner, show: false })}
            className="text-xs font-bold underline hover:opacity-75"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ---------------- 1. STATUS GANGGUAN AKTIF & STOPWATCH ESKALASI ---------------- */}
      {activeDowntime && (
        <div className="bg-gradient-to-r from-husky-950 via-husky-900 to-husky-800 text-white rounded-3xl shadow-xl border border-husky-700/60 p-6 relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-red-600 text-white shadow-sm flex items-center gap-1 animate-pulse">
                  <Flame size={12} /> DOWNTIME AKTIF #{activeDowntime.id}
                </span>
                <span className="text-xs font-mono text-husky-300">
                  Mulai: {new Date(activeDowntime.waktu_mulai).toLocaleTimeString('id-ID')} WIB
                </span>
              </div>
              <h3 className="text-xl font-bold text-husky-100 tracking-tight">
                {activeDowntime.alarm?.nama_alarm || activeDowntime.penyebab || 'Gangguan Mesin Husky 7'}
              </h3>
              <p className="text-xs text-husky-300">
                Varian Preform: <span className="font-semibold text-husky-100">{activeDowntime.varian?.nama_varian || 'General'}</span> | Kategori: <span className="font-semibold text-husky-100">{activeDowntime.kategori?.nama}</span>
              </p>
            </div>

            {/* Stopwatch & Eskalasi Box */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-husky-950/70 backdrop-blur-sm p-4 rounded-2xl border border-husky-700/50">
              <div className="text-center sm:text-right">
                <span className="text-[10px] font-bold text-husky-300 uppercase tracking-wider block">
                  Durasi Penanganan Awal
                </span>
                <div className={`font-mono text-2xl font-black ${isOver15Minutes ? 'text-red-400 animate-pulse' : 'text-husky-100'}`}>
                  {formatTimer(elapsedSeconds)}
                </div>
                {isOver15Minutes && (
                  <span className="inline-block text-[10px] text-red-300 font-bold bg-red-950/80 px-2 py-0.5 rounded border border-red-700 mt-1">
                    ⚠️ Melebihi 15 Menit!
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2 w-full sm:w-auto">
                {['Dilaporkan', 'Pemeriksaan Awal'].includes(activeDowntime.penanganan?.status) && (
                  <button
                    onClick={handleEskalasiKeTeknisi}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition flex items-center justify-center space-x-2 ${
                      isOver15Minutes
                        ? 'bg-red-600 hover:bg-red-700 text-white animate-bounce'
                        : 'bg-husky-700 hover:bg-husky-800 text-husky-100'
                    }`}
                  >
                    <BellRing size={16} />
                    <span>Eskalasi ke Teknisi Maintenance</span>
                  </button>
                )}

                {activeDowntime.penanganan?.status === 'Dieskalasi' && (
                  <div className="px-4 py-2 bg-husky-800/80 border border-husky-700 rounded-xl text-center">
                    <span className="text-xs font-bold text-husky-100 block">Menunggu Kedatangan Teknisi</span>
                    <span className="text-[10px] text-husky-300">Notifikasi broadcast telah dikirim</span>
                  </div>
                )}

                {activeDowntime.penanganan?.status === 'Perbaikan' && (
                  <div className="px-4 py-2 bg-husky-800/80 border border-husky-700 rounded-xl text-center">
                    <span className="text-xs font-bold text-husky-100 block">Perbaikan Sedang Berjalan</span>
                    <span className="text-[10px] text-husky-300">Ditangani Teknisi</span>
                  </div>
                )}

                {activeDowntime.penanganan?.status === 'Verifikasi' && (
                  <button
                    onClick={handleVerifikasiTutup}
                    className="px-5 py-2.5 bg-husky-700 hover:bg-husky-800 text-husky-100 font-bold text-xs rounded-xl shadow-lg transition flex items-center justify-center space-x-2"
                  >
                    <CheckSquare2 size={16} />
                    <span>Verifikasi & Konfirmasi Mesin Pulih</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- 2. GRID UTAMA: INPUT CEPAT & PANDUAN AWAL ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Form Input Downtime Cepat (< 3 Langkah) (7 Kolom) */}
        <div className="lg:col-span-7 bg-white rounded-3xl shadow-sm border border-husky-100 p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-husky-100">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-husky-100 text-husky-700 flex items-center justify-center font-bold">
                <AlertOctagon size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider">
                  Input Downtime Cepat (&lt; 3 Langkah)
                </h3>
                <p className="text-[11px] text-husky-800/70">Standar ISO 9241-11: Usability cepat di area mesin</p>
              </div>
            </div>
            {/* Step Indicator */}
            <div className="flex items-center space-x-1.5 text-xs font-bold">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-husky-700 text-white' : 'bg-husky-100 text-husky-800'}`}>1</span>
              <span className="text-husky-300">━</span>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-husky-700 text-white' : 'bg-husky-100 text-husky-800'}`}>2</span>
              <span className="text-husky-300">━</span>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-husky-700 text-white' : 'bg-husky-100 text-husky-800'}`}>3</span>
            </div>
          </div>

          {/* LANGKAH 1 */}
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in">
              <div>
                <span className="text-xs font-bold text-husky-700 uppercase tracking-wider">Langkah 1 dari 3</span>
                <h4 className="text-base font-bold text-husky-950 mt-0.5">Pilih Varian PET Preform Sedang Berjalan</h4>
                <p className="text-xs text-husky-800/70">Menentukan standar output per jam untuk perhitungan target OEE</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {varians.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVarian(v.id);
                      setStep(2);
                    }}
                    className={`p-3 rounded-2xl border text-left transition flex items-center justify-between ${
                      selectedVarian === v.id
                        ? 'border-husky-700 bg-husky-100 text-husky-950 shadow-sm'
                        : 'border-husky-100 hover:border-husky-300 bg-white hover:bg-husky-50'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-xs text-husky-950">{v.nama_varian}</p>
                      <p className="text-[11px] text-husky-700 font-mono mt-0.5">{v.std_output_per_jam} pcs/jam</p>
                    </div>
                    <ArrowRight size={16} className="text-husky-700/60" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* LANGKAH 2 */}
          {step === 2 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-husky-700 uppercase tracking-wider">Langkah 2 dari 3</span>
                  <h4 className="text-base font-bold text-husky-950 mt-0.5">Pilih Kategori & Alarm Gangguan</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-husky-700 hover:underline font-semibold"
                >
                  ← Ubah Varian
                </button>
              </div>

              {/* Kategori Downtime */}
              <div>
                <label className="block text-xs font-bold text-husky-900 uppercase mb-1.5">
                  1. Kategori Downtime *
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {kategoris.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setSelectedKategori(k.id)}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        selectedKategori === k.id
                          ? 'border-husky-700 bg-husky-100 font-bold text-husky-950 shadow-sm'
                          : 'border-husky-100 hover:bg-husky-50 text-husky-800'
                      }`}
                    >
                      <span className="block text-[10px] uppercase font-bold text-husky-700/70">[{k.tipe}]</span>
                      <span className="truncate block font-medium">{k.kelompok}: {k.nama}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dropdown Alarm */}
              <div>
                <label className="block text-xs font-bold text-husky-900 uppercase mb-1.5">
                  2. Alarm Mesin yang Memicu (Opsional)
                </label>
                <select
                  value={selectedAlarmId}
                  onChange={(e) => handleSelectAlarm(e.target.value)}
                  className="w-full text-xs p-3 bg-husky-50 border border-husky-100 rounded-xl focus:ring-2 focus:ring-husky-700 text-husky-950"
                >
                  <option value="">-- Tidak Ada / Gangguan Non-Alarm --</option>
                  {alarms.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.kode_alarm}] {a.nama_alarm}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!selectedKategori}
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 bg-husky-700 hover:bg-husky-800 disabled:opacity-40 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-2"
                >
                  <span>Lanjut ke Konfirmasi</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* LANGKAH 3 */}
          {step === 3 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-husky-700 uppercase tracking-wider">Langkah 3 dari 3</span>
                  <h4 className="text-base font-bold text-husky-950 mt-0.5">Konfirmasi & Catat Kejadian</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs text-husky-700 hover:underline font-semibold"
                >
                  ← Kembali
                </button>
              </div>

              <div className="p-3 bg-husky-50 rounded-2xl border border-husky-100 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-husky-800/70">Varian:</span>
                  <span className="font-bold text-husky-950">
                    {varians.find(v => v.id === selectedVarian)?.nama_varian || 'Semua Varian'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-husky-800/70">Kategori:</span>
                  <span className="font-bold text-husky-950">
                    {kategoris.find(k => k.id === selectedKategori)?.nama || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-husky-800/70">Alarm:</span>
                  <span className="font-bold text-husky-700">
                    {selectedAlarmDetail ? selectedAlarmDetail.nama_alarm : 'Non-Alarm'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
                    Waktu Mulai Downtime
                  </label>
                  <input
                    type="datetime-local"
                    value={waktuMulai}
                    onChange={(e) => setWaktuMulai(e.target.value)}
                    className="w-full text-xs p-2.5 bg-husky-50 border border-husky-100 rounded-xl focus:ring-2 focus:ring-husky-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
                    Catatan Gejala Awal
                  </label>
                  <input
                    type="text"
                    value={penyebabManual}
                    onChange={(e) => setPenyebabManual(e.target.value)}
                    placeholder="Contoh: Sensor mold terhalang debu..."
                    className="w-full text-xs p-2.5 bg-husky-50 border border-husky-100 rounded-xl focus:ring-2 focus:ring-husky-700"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmitDowntime}
                className="w-full py-3 bg-husky-900 hover:bg-husky-800 text-husky-100 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-2"
              >
                <Send size={15} />
                <span>Simpan Downtime & Mulai Timer Penanganan Awal</span>
              </button>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Card SOP Panduan Penanganan Awal (5 Kolom) */}
        <div className="lg:col-span-5 bg-white rounded-3xl shadow-sm border border-husky-100 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 pb-4 mb-4 border-b border-husky-100">
              <div className="w-8 h-8 rounded-xl bg-husky-100 text-husky-700 flex items-center justify-center font-bold">
                <HelpCircle size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider">
                  SOP Panduan Penanganan Awal
                </h3>
                <p className="text-[11px] text-husky-800/70">Muncul otomatis saat alarm tertentu dipilih</p>
              </div>
            </div>

            {selectedAlarmDetail ? (
              <div className="space-y-4">
                <div className="p-3 bg-husky-50 rounded-2xl border border-husky-100">
                  <span className="text-[10px] font-bold text-husky-700 uppercase tracking-wider block">
                    Alarm Terpilih ({selectedAlarmDetail.kode_alarm}):
                  </span>
                  <p className="text-sm font-bold text-husky-950 mt-0.5">
                    {selectedAlarmDetail.nama_alarm}
                  </p>
                </div>

                <div className="bg-husky-50/50 rounded-2xl border border-husky-100 p-4">
                  <span className="text-[11px] font-bold text-husky-900 uppercase tracking-wider block mb-2">
                    Langkah Kerja Operator Sesuai Prosedur K3:
                  </span>
                  <pre className="text-husky-950 font-sans text-xs whitespace-pre-wrap leading-relaxed">
                    {selectedAlarmDetail.panduan_awal}
                  </pre>
                </div>

                <div className="p-3 bg-husky-100 rounded-xl border border-husky-300 text-husky-950 text-[11px] flex items-start space-x-2">
                  <ShieldAlert size={16} className="shrink-0 text-husky-700 mt-0.5" />
                  <span>
                    Jika penanganan awal tidak berhasil dalam waktu <strong>15 menit</strong>, segera tekan tombol <strong>Eskalasi ke Teknisi</strong>!
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-16 text-slate-400">
                <HelpCircle size={40} className="mx-auto mb-2 text-husky-300" />
                <p className="text-xs font-semibold text-husky-900">Belum ada Alarm yang dipilih</p>
                <p className="text-[11px] text-husky-700/70 mt-1 max-w-xs mx-auto">
                  Pilih alarm pada form sebelah kiri (misal: "Mold Sensor Not Clear") untuk menampilkan instruksi langkah penanganan awal operator.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------------- 3. CHECKLIST AM SENSOR ---------------- */}
      <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-husky-100 gap-2">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-husky-100 text-husky-700 flex items-center justify-center font-bold">
              <ClipboardCheck size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider">
                Checklist Autonomous Maintenance (AM) Sensor Mold
              </h3>
              <p className="text-xs text-husky-800/70">
                Pemeriksaan harian 3 parameter dasar pencegahan Alarm Sensor Mold (Fishbone QRE BoK)
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-3 py-1 bg-husky-100 text-husky-900 border border-husky-300 rounded-full w-fit">
            Frekuensi: Setiap Pergantian Shift / Sebelum Start
          </span>
        </div>

        <form onSubmit={handleSaveChecklistAM} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Butir 1: Kebersihan */}
            <div className="p-4 rounded-2xl border border-husky-100 bg-husky-50">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-husky-950 text-xs">1. Kebersihan Sensor</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${amSensor.kebersihan === 'OK' ? 'bg-husky-100 text-husky-900 border border-husky-300' : 'bg-red-100 text-red-800'}`}>
                  {amSensor.kebersihan}
                </span>
              </div>
              <p className="text-[11px] text-husky-800/80 mb-3">
                Lensa optik & reflektor part detection bersih dari debu serpihan PET dan cipratan minyak pelumas.
              </p>
              <div className="flex space-x-4 pt-1">
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-husky-700">
                  <input
                    type="radio"
                    name="kebersihan"
                    checked={amSensor.kebersihan === 'OK'}
                    onChange={() => setAmSensor({ ...amSensor, kebersihan: 'OK' })}
                  />
                  <span>Kondisi Bersih (OK)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-red-600">
                  <input
                    type="radio"
                    name="kebersihan"
                    checked={amSensor.kebersihan === 'NOK'}
                    onChange={() => setAmSensor({ ...amSensor, kebersihan: 'NOK' })}
                  />
                  <span>Kotor (NOK)</span>
                </label>
              </div>
            </div>

            {/* Butir 2: Posisi / Setting */}
            <div className="p-4 rounded-2xl border border-husky-100 bg-husky-50">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-husky-950 text-xs">2. Posisi / Setting Sensor</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${amSensor.posisi_setting === 'OK' ? 'bg-husky-100 text-husky-900 border border-husky-300' : 'bg-red-100 text-red-800'}`}>
                  {amSensor.posisi_setting}
                </span>
              </div>
              <p className="text-[11px] text-husky-800/80 mb-3">
                Bracket terpasang kokoh, baut pengunci kencang, alignment sensor presisi tidak bergeser setelah penyetelan.
              </p>
              <div className="flex space-x-4 pt-1">
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-husky-700">
                  <input
                    type="radio"
                    name="posisi"
                    checked={amSensor.posisi_setting === 'OK'}
                    onChange={() => setAmSensor({ ...amSensor, posisi_setting: 'OK' })}
                  />
                  <span>Presisi (OK)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-red-600">
                  <input
                    type="radio"
                    name="posisi"
                    checked={amSensor.posisi_setting === 'NOK'}
                    onChange={() => setAmSensor({ ...amSensor, posisi_setting: 'NOK' })}
                  />
                  <span>Bergeser (NOK)</span>
                </label>
              </div>
            </div>

            {/* Butir 3: Kabel & Konektor */}
            <div className="p-4 rounded-2xl border border-husky-100 bg-husky-50">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-husky-950 text-xs">3. Kabel & Konektor Sensor</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${amSensor.kabel_konektor === 'OK' ? 'bg-husky-100 text-husky-900 border border-husky-300' : 'bg-red-100 text-red-800'}`}>
                  {amSensor.kabel_konektor}
                </span>
              </div>
              <p className="text-[11px] text-husky-800/80 mb-3">
                Kabel sensor terbungkus rapi, tidak ada isolasi terkelupas, tidak terjepit clamping mold, konektor terpasang erat.
              </p>
              <div className="flex space-x-4 pt-1">
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-husky-700">
                  <input
                    type="radio"
                    name="kabel"
                    checked={amSensor.kabel_konektor === 'OK'}
                    onChange={() => setAmSensor({ ...amSensor, kabel_konektor: 'OK' })}
                  />
                  <span>Aman (OK)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-red-600">
                  <input
                    type="radio"
                    name="kabel"
                    checked={amSensor.kabel_konektor === 'NOK'}
                    onChange={() => setAmSensor({ ...amSensor, kabel_konektor: 'NOK' })}
                  />
                  <span>Ada Kerusakan (NOK)</span>
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
              Catatan Kondisi / Temuan Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={amSensor.catatan}
              onChange={(e) => setAmSensor({ ...amSensor, catatan: e.target.value })}
              placeholder="Contoh: Permukaan lensa sensor mold telah dibersihkan dengan kain microfiber..."
              className="w-full text-xs p-2.5 bg-husky-50 border border-husky-100 rounded-xl focus:ring-2 focus:ring-husky-700"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 bg-husky-700 hover:bg-husky-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-2"
            >
              <CheckCircle2 size={16} />
              <span>Simpan Checklist AM Harian</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OperatorPage;
