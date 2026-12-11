import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { sanitizeAlarmText } from '../utils/alarmDisplay';
import OperatorAMPage from './OperatorAMPage';
import {
  History,
  CheckCircle2,
  AlertTriangle,
  Send,
  RefreshCw,
  Info
} from 'lucide-react';

const OperatorPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'report';

  // 9 Varian Standar PET Preform
  const DEFAULT_VARIANTS = [
    { id: 1, nama_varian: '17.0 GR Clear', std_output_per_jam: 3200 },
    { id: 2, nama_varian: '12.5 GR HY/HPP Clear', std_output_per_jam: 3600 },
    { id: 3, nama_varian: '9.12 GR SIPA Blue Aqua', std_output_per_jam: 4000 },
    { id: 4, nama_varian: '9.12 GR SIPA Clear', std_output_per_jam: 4000 },
    { id: 5, nama_varian: '24.8 GR Hypet Blue AWI', std_output_per_jam: 2800 },
    { id: 6, nama_varian: '24.8 GR Hypet Clear', std_output_per_jam: 2800 },
    { id: 7, nama_varian: '14 GR Hypet (UI-)', std_output_per_jam: 3400 },
    { id: 8, nama_varian: '24.8 GR Hypet Blue Aqua', std_output_per_jam: 2800 },
    { id: 9, nama_varian: '14.5 GR', std_output_per_jam: 3400 }
  ];

  // Helper Shift Otomatis
  const getActiveShift = () => {
    const hour = new Date().getHours();
    if (hour >= 7 && hour < 15) return { name: 'Shift 1' };
    if (hour >= 15 && hour < 23) return { name: 'Shift 2' };
    return { name: 'Shift 3' };
  };

  const currentShift = getActiveShift();

  // State Data Produksi & Pelaporan
  // Data Downtime & Master
  const [varians, setVarians] = useState(DEFAULT_VARIANTS);
  const [kategoris, setKategoris] = useState([]);
  const [downtimeList, setDowntimeList] = useState([]);

  // Form Lapor Downtime
  const [formData, setFormData] = useState({
    varian_nama: DEFAULT_VARIANTS[0].nama_varian,
    shift: currentShift.name,
    waktu_mulai: new Date().toISOString().slice(0, 16),
    kategori_id: '',
    kategori_nama: 'Mold',
    penyebab: '',
    alarm_id: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState({ type: '', text: '' });

  const fetchData = async () => {
    try {
      const [varRes, katRes, dtRes] = await Promise.all([
        api.get('/master/varian').catch(() => null),
        api.get('/master/kategori').catch(() => null),
        api.get('/downtime?limit=25').catch(() => null)
      ]);

      if (varRes?.data?.data?.length) setVarians(varRes.data.data);
      if (katRes?.data?.data?.length) setKategoris(katRes.data.data);
      if (dtRes?.data?.success) {
        setDowntimeList(dtRes.data.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSetNow = () => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setFormData(prev => ({ ...prev, waktu_mulai: local }));
  };

  const handleReportDowntime = async (e) => {
    e.preventDefault();
    setFormFeedback({ type: '', text: '' });

    if (!formData.penyebab.trim()) {
      setFormFeedback({ type: 'error', text: 'Deskripsi gejala/alarm wajib diisi' });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        mesin_id: 1,
        varian_id: varians.find(v => v.nama_varian === formData.varian_nama)?.id || 1,
        kategori_id: formData.kategori_id ? parseInt(formData.kategori_id) : (kategoris[0]?.id || 5),
        penyebab: `[${formData.shift}] ${formData.penyebab}`,
        waktu_mulai: new Date(formData.waktu_mulai).toISOString()
      };

      const res = await api.post('/downtime', payload);
      if (res.data?.success) {
        setFormFeedback({ type: 'success', text: 'Laporan downtime berhasil dikirim ke teknisi' });
        fetchData();
        setFormData(prev => ({ ...prev, penyebab: '' }));
      } else {
        setFormFeedback({ type: 'error', text: res.data?.message || 'Gagal mengirim laporan' });
      }
    } catch (err) {
      setFormFeedback({ type: 'error', text: err.response?.data?.message || 'Koneksi backend bermasalah' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* ============================================================== */}
      {/* 1. DOWNTIME REPORTING */}
      {/* ============================================================== */}
      {currentTab === 'report' && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-sm max-w-3xl mx-auto space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">Formulir Pencatatan Downtime Cepat</h3>
          </div>

          {/* Aturan Sistem Callout */}
          <div className="p-4 rounded-xl bg-[#fdfdff] border border-neutral-300 text-neutral-800 text-sm flex items-start gap-3">
            <Info size={18} className="text-[#e71b40] shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-neutral-900 block mb-0.5">Aturan Sistem bagi Operator:</strong>
              Operator hanya melaporkan gejala yang terlihat dan waktu mesin berhenti. Penetapan akar masalah teknis dan konfirmasi mesin kembali berproduksi dilakukan oleh teknisi maintenance.
            </div>
          </div>

          {formFeedback.text && (
            <div className={`p-3.5 rounded-xl text-sm font-semibold flex items-center gap-2 ${
              formFeedback.type === 'success'
                ? 'bg-[#83fd80] text-black border border-[#83fd80]'
                : 'bg-white text-[#e71b40] border border-[#e71b40]'
            }`}>
              {formFeedback.type === 'success' ? <CheckCircle2 size={18} className="shrink-0" /> : <AlertTriangle size={18} className="shrink-0" />}
              <span>{formFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleReportDowntime} className="space-y-4 sm:space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Product Variant */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                  1. Product Variant (Sedang Diproduksi)
                </label>
                <select
                  value={formData.varian_nama}
                  onChange={(e) => setFormData({ ...formData, varian_nama: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-semibold text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                  required
                >
                  {varians.map(v => (
                    <option key={v.id} value={v.nama_varian}>{v.nama_varian}</option>
                  ))}
                </select>
              </div>

              {/* Shift */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                  2. Shift Operasional
                </label>
                <select
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-semibold text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                >
                  <option value="Shift 1">Shift 1 (07:00 - 15:00 WIB)</option>
                  <option value="Shift 2">Shift 2 (15:00 - 23:00 WIB)</option>
                  <option value="Shift 3">Shift 3 (23:00 - 07:00 WIB)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Downtime Start */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                    3. Downtime Start (Waktu Berhenti)
                  </label>
                  <button
                    type="button"
                    onClick={handleSetNow}
                    className="text-xs text-[#e71b40] hover:underline font-bold py-1 px-2 rounded-lg hover:bg-neutral-100 shrink-0"
                  >
                    Set Sekarang
                  </button>
                </div>
                <input
                  type="datetime-local"
                  value={formData.waktu_mulai}
                  onChange={(e) => setFormData({ ...formData, waktu_mulai: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-semibold text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                  required
                />
              </div>

              {/* Initial Category */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                  4. Initial Category (Kategori Awal Gangguan)
                </label>
                <select
                  value={formData.kategori_id}
                  onChange={(e) => setFormData({ ...formData, kategori_id: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-semibold text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                >
                  <option value="">Pilih Kategori Awal...</option>
                  {kategoris.length > 0 ? (
                    kategoris.map(k => (
                      <option key={k.id} value={k.id}>{k.tipe}: {k.nama}</option>
                    ))
                  ) : (
                    <>
                      <option value="1">Unplanned: Gangguan Sensor Mold / Ejector</option>
                      <option value="2">Unplanned: Kerusakan Mekanikal / Hidrolik</option>
                      <option value="3">Unplanned: Suhu & Tekanan Injeksi</option>
                      <option value="4">Planned: Ganti Cetakan (Change Mold)</option>
                      <option value="5">Planned: Pembersihan & Ganti Warna</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* Problem Description */}
            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                5. Problem Description (Gejala Masalah / Pesan Alarm Layar)
              </label>
              <textarea
                rows={3}
                value={formData.penyebab}
                onChange={(e) => setFormData({ ...formData, penyebab: e.target.value })}
                placeholder="Contoh: Muncul alarm 'Mold Sensor Not Clear' pada panel layar Husky 7..."
                className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                required
              ></textarea>
            </div>

            {/* Submit Button */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'history' })}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-200 text-sm font-semibold text-neutral-600 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-[#e71b40] hover:bg-[#be123c] text-[#fdfdff] font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send size={16} />
                <span>{submitting ? 'Mengirim Laporan...' : 'Kirim Laporan Downtime'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. DOWNTIME HISTORY */}
      {/* ============================================================== */}
      {currentTab === 'history' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-neutral-200 flex items-center justify-between gap-3">
            <h3 className="text-base sm:text-sm font-bold text-neutral-900">Riwayat Laporan Downtime Operator</h3>
            <button
              type="button"
              onClick={fetchData}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-500 hover:text-neutral-800 rounded-xl hover:bg-neutral-100 transition shrink-0"
              title="Refresh Riwayat"
              aria-label="Refresh Riwayat"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {downtimeList.length === 0 ? (
              <div className="py-10 px-4 text-center text-sm text-neutral-400">
                Belum ada catatan downtime yang dilaporkan
              </div>
            ) : (
              downtimeList.map((dt) => {
                const isComplete = Boolean(dt.waktu_selesai) ||
                  ['Verifikasi', 'Ditutup'].includes(dt.penanganan?.status);
                const status = isComplete ? 'Selesai' : 'Dalam Perbaikan';
                return (
                  <div key={dt.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-neutral-500 block">
                          {new Date(dt.waktu_mulai).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })} WIB
                        </span>
                        <h4 className="text-sm font-bold text-neutral-900 mt-0.5">
                          {dt.varian?.nama_varian || '17.0 GR Clear'}
                        </h4>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${
                        isComplete
                          ? 'bg-[#83fd80] text-black border-[#83fd80]'
                          : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                      }`}>
                        {isComplete && <CheckCircle2 size={12} className="inline mr-1" />}
                        {status}
                      </span>
                    </div>

                    <p className="text-sm text-neutral-800 bg-[#fdfdff] p-2.5 rounded-xl border border-neutral-200">
                      {sanitizeAlarmText(dt.penyebab || dt.alarm?.nama_alarm || '-')}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-600 pt-1">
                      <span className="truncate">{dt.kategori?.nama || 'Sensor Mold / Ejector'}</span>
                      <span className="font-bold text-neutral-900 shrink-0">
                        {dt.durasi_menit ? `${dt.durasi_menit} Menit` : (
                          <span className="text-[#e71b40] italic">Aktif Berjalan</span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">Waktu Kejadian</th>
                  <th className="py-3 px-4">Varian PET</th>
                  <th className="py-3 px-4">Kategori Awal</th>
                  <th className="py-3 px-4">Deskripsi Gejala / Masalah</th>
                  <th className="py-3 px-4">Status Penanganan</th>
                  <th className="py-3 px-4">Total Durasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {downtimeList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-neutral-400">
                      Belum ada catatan downtime yang dilaporkan
                    </td>
                  </tr>
                ) : (
                  downtimeList.map((dt) => {
                    const isComplete = Boolean(dt.waktu_selesai) ||
                      ['Verifikasi', 'Ditutup'].includes(dt.penanganan?.status);
                    const status = isComplete ? 'Selesai' : 'Dalam Perbaikan';
                    return (
                      <tr key={dt.id} className="hover:bg-neutral-50 transition">
                        <td className="py-3 px-4 whitespace-nowrap font-medium text-neutral-700">
                          {new Date(dt.waktu_mulai).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })} WIB
                        </td>
                        <td className="py-3 px-4 font-bold text-neutral-900">
                          {dt.varian?.nama_varian || '17.0 GR Clear'}
                        </td>
                        <td className="py-3 px-4 text-neutral-600">
                          {dt.kategori?.nama || 'Sensor Mold / Ejector'}
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate text-neutral-800">
                          {sanitizeAlarmText(dt.penyebab || dt.alarm?.nama_alarm || '-')}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            isComplete
                              ? 'bg-[#83fd80] text-black border-[#83fd80]'
                              : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                          }`}>
                            {isComplete && <CheckCircle2 size={12} className="inline mr-1" />}
                            {status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-neutral-900">
                          {dt.durasi_menit ? `${dt.durasi_menit} Menit` : (
                            <span className="text-[#e71b40] italic font-semibold">Aktif Berjalan</span>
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
      )}

      {/* ============================================================== */}
      {/* 4. MAINTENANCE STATUS (Read-Only) */}
      {/* ============================================================== */}
      {currentTab === 'maintenance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {downtimeList.slice(0, 6).map((dt) => {
              const isComplete = Boolean(dt.waktu_selesai) ||
                ['Verifikasi', 'Ditutup'].includes(dt.penanganan?.status);

              return (
                <div key={dt.id} className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 shadow-sm space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                    <div>
                      <span className="text-xs font-extrabold text-[#e71b40] uppercase tracking-wider block">
                        Tiket #{dt.id}
                      </span>
                      <h4 className="text-sm font-bold text-neutral-900 mt-0.5">
                        Husky 7
                      </h4>
                    </div>
                    <span className="text-xs bg-neutral-100 px-2.5 py-1 rounded-lg font-bold text-neutral-700">
                      {new Date(dt.waktu_mulai).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                    </span>
                  </div>

                  <p className="text-sm text-neutral-700 leading-relaxed bg-[#fdfdff] p-3 rounded-xl border border-neutral-200">
                    {sanitizeAlarmText(dt.penyebab || 'Pemeriksaan alarm')}
                  </p>

                  <div className="flex items-center gap-2 pt-1 text-sm font-bold text-neutral-800">
                    {isComplete && <CheckCircle2 size={16} className="text-[#83fd80]" />}
                    <span>{isComplete ? 'Selesai' : 'Dalam Perbaikan'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {currentTab === 'am' && <OperatorAMPage />}

    </div>
  );
};

export default OperatorPage;
