import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { sanitizeAlarmText } from '../utils/alarmDisplay';
import TeknisiPMPage from './TeknisiPMPage';
import {
  History,
  Check,
  X,
  RefreshCw,
  Search,
  Camera
} from 'lucide-react';

const TeknisiPage = () => {
  const [searchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'reports';

  const [tickets, setTickets] = useState([]);

  // Ticket selected in the diagnosis and repair form
  const [selectedTicket, setSelectedTicket] = useState(null);

  // State Form Diagnosis & Repair
  const [diagnosisForm, setDiagnosisForm] = useState({
    hasil_diagnosis: '',
    root_cause: '',
    tindakan_perbaikan: '',
    foto_name: ''
  });
  const [startingRepair, setStartingRepair] = useState(false);
  const [savingDiagnosis, setSavingDiagnosis] = useState(false);

  const [searchHistory, setSearchHistory] = useState('');

  const fetchTickets = async () => {
    try {
      const res = await api.get('/downtime?limit=50');
      if (res.data?.success) {
        setTickets(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching tickets:', err);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    if (currentTab !== 'repair') return undefined;
    const intervalId = setInterval(fetchTickets, 15000);
    return () => clearInterval(intervalId);
  }, [currentTab]);

  const repairableTickets = tickets.filter(t =>
    !t.waktu_selesai && ['Dilaporkan', 'Dieskalasi', 'Perbaikan'].includes(t.penanganan?.status)
  );
  const completedTickets = tickets.filter(t =>
    Boolean(t.waktu_selesai) || ['Verifikasi', 'Ditutup'].includes(t.penanganan?.status)
  );
  const historySearch = searchHistory.trim().toLowerCase();
  const visibleHistoryTickets = completedTickets
    .filter(t => !historySearch || [
      t.id,
      t.varian?.nama_varian,
      t.penyebab,
      t.penanganan?.tindakan
    ].some(value => String(value || '').toLowerCase().includes(historySearch)))
    .slice(0, 15);

  const handleSelectTicket = (ticket) => {
    setSelectedTicket(ticket);
    setDiagnosisForm({
      hasil_diagnosis: ticket.penanganan?.tindakan || '',
      root_cause: ticket.penyebab || 'Keausan lensa optik sensor mold akibat uap oli dan serbuk resin',
      tindakan_perbaikan: 'Pembersihan kaca sensor dengan larutan IPA & realignment emiter',
      foto_name: ''
    });
    if (['Dilaporkan', 'Dieskalasi'].includes(ticket.penanganan?.status)) {
      handleStartRepair(ticket);
    }
  };

  const handleStartRepair = async (ticket) => {
    if (!ticket) return;
    setStartingRepair(true);

    try {
      const res = await api.post(`/penanganan/${ticket.id}/mulai-perbaikan`);
      if (!res.data?.success || !res.data.data) {
        throw new Error(res.data?.message || 'Gagal memulai perbaikan');
      }

      setSelectedTicket(currentTicket => currentTicket?.id === ticket.id ? {
        ...currentTicket,
        penanganan: { ...currentTicket.penanganan, ...res.data.data }
      } : currentTicket);
      setTickets(currentTickets => currentTickets.map(ticket =>
        ticket.id === res.data.data.downtime_id
          ? { ...ticket, penanganan: { ...ticket.penanganan, ...res.data.data } }
          : ticket
      ));
    } catch (err) {
      setSelectedTicket(currentTicket => currentTicket?.id === ticket.id ? null : currentTicket);
      alert('Gagal memulai perbaikan: ' + (err.response?.data?.message || err.message));
    } finally {
      setStartingRepair(false);
    }
  };

  const handleSaveDiagnosis = async (e) => {
    e.preventDefault();
    if (!selectedTicket) return;
    if (selectedTicket.penanganan?.status !== 'Perbaikan') {
      alert('Tiket sedang disiapkan untuk perbaikan. Coba lagi sebentar.');
      return;
    }
    setSavingDiagnosis(true);

    try {
      const tindakan = [
        `Diagnosis: ${diagnosisForm.hasil_diagnosis}`,
        `Root Cause: ${diagnosisForm.root_cause}`,
        `Tindakan: ${diagnosisForm.tindakan_perbaikan}`
      ].join('\n');

      await api.post(`/penanganan/${selectedTicket.id}/selesai-perbaikan`, { tindakan });

      setSelectedTicket(null);
      await fetchTickets();
      alert('Perbaikan selesai. Tiket ditutup dan downtime berakhir.');
    } catch (err) {
      alert('Gagal menyimpan: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingDiagnosis(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* ============================================================== */}
      {/* 1. DOWNTIME REPORTS */}
      {/* ============================================================== */}
      {currentTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-neutral-200 flex items-center justify-between gap-3">
            <h3 className="text-base sm:text-sm font-bold text-neutral-900">Daftar Laporan Gangguan Masuk dari Operator</h3>
            <button
              type="button"
              onClick={fetchTickets}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-500 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition shrink-0"
              title="Refresh Laporan"
              aria-label="Refresh Laporan"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {tickets.slice(0, 20).map((t) => {
              const isComplete = Boolean(t.waktu_selesai) ||
                ['Verifikasi', 'Ditutup'].includes(t.penanganan?.status);
              const status = isComplete ? 'Selesai' : 'Dalam Perbaikan';
              return (
                <div key={t.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[#e71b40]">#{t.id}</span>
                        <span className="text-xs font-semibold text-neutral-500">
                          {new Date(t.waktu_mulai).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB · Shift 1
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-neutral-900 mt-0.5">
                        {t.varian?.nama_varian || '17.0 GR Clear'}
                      </h4>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${
                      isComplete
                        ? 'bg-[#83fd80] text-black border-[#83fd80]'
                        : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                    }`}>
                      {isComplete && <Check size={12} className="inline mr-1" />}
                      {status}
                    </span>
                  </div>

                  <p className="text-sm text-neutral-800 bg-[#fdfdff] p-2.5 rounded-xl border border-neutral-200">
                    {sanitizeAlarmText(t.penyebab || 'Alarm mold sensor not clear')}
                  </p>

                  <div>
                    <span className="inline-block bg-neutral-100 px-2.5 py-1 rounded-lg text-xs font-bold text-neutral-800">
                      {t.kategori?.nama || 'Sensor Mold'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">Downtime ID</th>
                  <th className="py-3 px-4">Product Variant</th>
                  <th className="py-3 px-4">Shift</th>
                  <th className="py-3 px-4">Downtime Start</th>
                  <th className="py-3 px-4">Problem Category</th>
                  <th className="py-3 px-4">Problem Description</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {tickets.slice(0, 20).map((t) => {
                    const isComplete = Boolean(t.waktu_selesai) ||
                      ['Verifikasi', 'Ditutup'].includes(t.penanganan?.status);
                    const status = isComplete ? 'Selesai' : 'Dalam Perbaikan';
                  return (
                    <tr key={t.id} className="hover:bg-neutral-50 transition">
                      <td className="py-3.5 px-4 font-extrabold text-[#e71b40]">
                        #{t.id}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-neutral-900">
                        {t.varian?.nama_varian || '17.0 GR Clear'}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-neutral-700">
                        Shift 1
                      </td>
                      <td className="py-3.5 px-4 text-neutral-600 whitespace-nowrap">
                        {new Date(t.waktu_mulai).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                      </td>
                      <td className="py-3.5 px-4 text-neutral-700">
                        <span className="bg-neutral-100 px-2 py-0.5 rounded text-[10px] font-bold text-neutral-800">
                          {t.kategori?.nama || 'Sensor Mold'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-800 max-w-xs truncate">
                        {sanitizeAlarmText(t.penyebab || 'Alarm mold sensor not clear')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          isComplete
                            ? 'bg-[#83fd80] text-black border-[#83fd80]'
                            : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                        }`}>
                          {isComplete && <Check size={12} className="inline mr-1" />}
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
      )}

      {/* ============================================================== */}
      {/* 3. DIAGNOSIS & REPAIR MANAGEMENT */}
      {/* ============================================================== */}
      {currentTab === 'repair' && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-sm max-w-3xl mx-auto space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">Form Diagnosis & Tindakan Perbaikan Teknisi</h3>
          </div>

          <form onSubmit={handleSaveDiagnosis} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                Pilih Tiket Gangguan Husky 7
              </label>
              <select
                value={selectedTicket?.id || ''}
                disabled={startingRepair}
                onChange={(e) => {
                  const ticketId = parseInt(e.target.value, 10);
                  const ticket = repairableTickets.find(item => item.id === ticketId);
                  if (ticket) {
                    handleSelectTicket(ticket);
                  } else {
                    setSelectedTicket(null);
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-bold text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
              >
                <option value="">Pilih tiket yang dilaporkan atau sedang diperbaiki...</option>
                {repairableTickets.map(t => (
                  <option key={t.id} value={t.id}>
                    #{t.id} - {t.varian?.nama_varian || 'Varian'} - {t.kategori?.nama || 'Sensor Mold'} ({t.penanganan?.status || 'Reported'})
                  </option>
                ))}
              </select>
              {repairableTickets.length === 0 && (
                <p className="mt-1.5 text-xs text-neutral-500">
                  Tidak ada tiket yang sedang menunggu atau menjalani perbaikan.
                </p>
              )}
              {startingRepair && (
                <p className="mt-1.5 text-xs text-neutral-500">
                  Menyiapkan tiket untuk perbaikan...
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                1. Hasil Diagnosis Pemeriksaan Lapangan
              </label>
              <textarea
                rows={3}
                value={diagnosisForm.hasil_diagnosis}
                onChange={(e) => setDiagnosisForm({ ...diagnosisForm, hasil_diagnosis: e.target.value })}
                placeholder="Contoh: Sinar optik emiter sensor mold terhalang debu residu PET..."
                className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                required
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                2. Akar Masalah Teknis (Root Cause)
              </label>
              <input
                type="text"
                value={diagnosisForm.root_cause}
                onChange={(e) => setDiagnosisForm({ ...diagnosisForm, root_cause: e.target.value })}
                placeholder="Contoh: Degradasi lensa sensor optik M18 akibat siklus panas cetakan"
                className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-bold text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                3. Tindakan Perbaikan yang Dilakukan
              </label>
              <textarea
                rows={3}
                value={diagnosisForm.tindakan_perbaikan}
                onChange={(e) => setDiagnosisForm({ ...diagnosisForm, tindakan_perbaikan: e.target.value })}
                placeholder="Contoh: Pembersihan lensa sensor menggunakan cairan IPA dan uji coba buka-tutup cetakan..."
                className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:bg-white focus:ring-2 focus:ring-[#e71b40] focus:outline-none"
                required
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                4. Lampiran Foto / Dokumentasi
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 min-h-[44px] p-3 bg-neutral-50 border border-dashed border-neutral-300 rounded-xl text-sm text-neutral-600 hover:bg-neutral-100 cursor-pointer flex items-center justify-center gap-2">
                  <Camera size={18} className="text-[#e71b40] shrink-0" />
                  <span className="truncate">{diagnosisForm.foto_name || 'Unggah Foto Bukti'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setDiagnosisForm({ ...diagnosisForm, foto_name: e.target.files[0].name });
                      }
                    }}
                  />
                </label>
                {diagnosisForm.foto_name && (
                  <button
                    type="button"
                    onClick={() => setDiagnosisForm({ ...diagnosisForm, foto_name: '' })}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-[#e71b40] rounded-xl hover:bg-neutral-100"
                    aria-label="Hapus lampiran foto"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-3">
              <button
                type="submit"
                disabled={!selectedTicket || selectedTicket.penanganan?.status !== 'Perbaikan' || startingRepair || savingDiagnosis}
                className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-[#e71b40] hover:bg-[#be123c] text-[#fdfdff] font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Check size={18} />
                <span>{savingDiagnosis ? 'Menyimpan...' : 'Selesai'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. MAINTENANCE WORK HISTORY */}
      {/* ============================================================== */}
      {currentTab === 'history' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-base font-bold text-neutral-900">Riwayat Pekerjaan Perbaikan</h3>
            <div className="relative w-full sm:w-72">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchHistory}
                onChange={(e) => setSearchHistory(e.target.value)}
                placeholder="Cari tiket / tindakan..."
                className="w-full min-h-[44px] pl-10 pr-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
              />
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {visibleHistoryTickets.length === 0 ? (
              <div className="py-8 text-center text-sm text-neutral-400">
                Belum ada pekerjaan yang selesai
              </div>
            ) : visibleHistoryTickets.map((t) => (
              <div key={t.id} className="py-4 space-y-2.5 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#e71b40]">#{t.id}</span>
                      <span className="text-xs text-neutral-500">
                        {new Date(t.waktu_mulai).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-neutral-900 mt-0.5">
                      {t.varian?.nama_varian || '17.0 GR Clear'}
                    </h4>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#83fd80] text-black border border-[#83fd80] shrink-0">
                    <Check size={12} className="inline mr-1" />
                    Selesai
                  </span>
                </div>

                <div className="bg-[#fdfdff] rounded-xl border border-neutral-200 p-3 space-y-1.5 text-sm">
                  <div>
                    <span className="text-xs font-bold text-neutral-500 uppercase block">Akar Masalah</span>
                    <p className="font-medium text-neutral-800">
                      {t.penyebab ? sanitizeAlarmText(t.penyebab) : 'Residu PET menghalangi sensor mold'}
                    </p>
                  </div>
                  <div className="pt-1 border-t border-neutral-100">
                    <span className="text-xs font-bold text-neutral-500 uppercase block">Tindakan</span>
                    <p className="text-neutral-700">
                      {t.penanganan?.tindakan || 'Pembersihan sensor & realignment braket optik'}
                    </p>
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
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Downtime Ref</th>
                  <th className="py-3 px-4">Varian PET</th>
                  <th className="py-3 px-4">Akar Masalah (Root Cause)</th>
                  <th className="py-3 px-4">Tindakan Perbaikan</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {visibleHistoryTickets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-neutral-400">
                      Belum ada pekerjaan yang selesai
                    </td>
                  </tr>
                ) : visibleHistoryTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-neutral-50 transition">
                    <td className="py-3.5 px-4 font-medium text-neutral-600 whitespace-nowrap">
                      {new Date(t.waktu_mulai).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-[#e71b40]">
                      #{t.id}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-neutral-900">
                      {t.varian?.nama_varian || '17.0 GR Clear'}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-neutral-800 max-w-xs">
                      {t.penyebab ? sanitizeAlarmText(t.penyebab) : 'Residu PET menghalangi sensor mold'}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-600 max-w-xs">
                      {t.penanganan?.tindakan || 'Pembersihan sensor & realignment braket optik'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#83fd80] text-black border border-[#83fd80]">
                        <Check size={12} className="inline mr-1" />
                        Selesai
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {currentTab === 'pm' && <TeknisiPMPage />}

    </div>
  );
};

export default TeknisiPage;
