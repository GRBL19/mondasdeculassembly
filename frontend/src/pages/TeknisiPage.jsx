import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  CheckSquare,
  Calendar,
  Layers,
  ArrowRight,
  Send,
  AlertCircle,
  FileText,
  RotateCcw,
  User,
  ShieldCheck,
  Flame,
  Check,
  X
} from 'lucide-react';

const TeknisiPage = () => {
  const [activeTab, setActiveTab] = useState('kanban');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban');

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [tindakanForm, setTindakanForm] = useState({
    waktu_mulai_perbaikan: new Date().toISOString().slice(0, 16),
    komponen_ditangani: 'Sensor Mold Part Detection',
    tindakan: '',
    penggantian_part: false,
    nama_part_baru: ''
  });

  const [pmSchedules, setPmSchedules] = useState([
    {
      id: 1,
      komponen: 'Sensor Mold Part Detection & Alignment',
      interval_hari: 7,
      tanggal_rencana: '2026-11-05',
      status: 'Terjadwal',
      keterangan: 'Pembersihan mendalam lensa optik & kalibrasi threshold bracket'
    },
    {
      id: 2,
      komponen: 'Kabel & Konektor Sensor Ejector/Mold',
      interval_hari: 14,
      tanggal_rencana: '2026-11-10',
      status: 'Terjadwal',
      keterangan: 'Pemeriksaan tahanan isolasi & kontinuitas kabel fleksibel robot'
    },
    {
      id: 3,
      komponen: 'Sirkuit Pendingin & Chiller Hidrolik Mesin',
      interval_hari: 14,
      tanggal_rencana: '2026-11-03',
      status: 'Mendekati Jadwal',
      keterangan: 'Pembersihan filter oli hidrolik & pengecekan valve pendingin'
    },
    {
      id: 4,
      komponen: 'Proximity Sensor & Clamping Positioner',
      interval_hari: 30,
      tanggal_rencana: '2026-11-20',
      status: 'Terjadwal',
      keterangan: 'Pengecekan batas clamping dan sensor pergerakan mold'
    }
  ]);
  const [pmModalOpen, setPmModalOpen] = useState(false);
  const [selectedPm, setSelectedPm] = useState(null);
  const [pmRealisasiForm, setPmRealisasiForm] = useState({
    tanggal_realisasi: new Date().toISOString().slice(0, 10),
    hasil: 'Baik & Kalibrasi OK',
    tindak_lanjut: ''
  });

  const [alertBanner, setAlertBanner] = useState({ show: false, type: '', message: '' });

  const fetchTickets = async () => {
    try {
      const res = await api.get('/downtime');
      if (res.data?.success) {
        setTickets(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching technician tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    const interval = setInterval(fetchTickets, 10000);
    return () => clearInterval(interval);
  }, []);

  const ticketsDilaporkan = tickets.filter(t =>
    t.penanganan && ['Dilaporkan', 'Pemeriksaan Awal', 'Dieskalasi'].includes(t.penanganan.status)
  );

  const ticketsPerbaikan = tickets.filter(t =>
    t.penanganan && t.penanganan.status === 'Perbaikan'
  );

  const ticketsVerifikasi = tickets.filter(t =>
    t.penanganan && t.penanganan.status === 'Verifikasi'
  );

  const handleMulaiPerbaikan = async (ticket) => {
    try {
      await api.post(`/penanganan/${ticket.id}/mulai-perbaikan`);
      setAlertBanner({
        show: true,
        type: 'success',
        message: `Status perbaikan dimulai untuk tiket downtime #${ticket.id}. Silakan catat tindakan teknis.`
      });
      fetchTickets();
      setSelectedTicket(ticket);
      setIsActionModalOpen(true);
    } catch (err) {
      setAlertBanner({
        show: true,
        type: 'error',
        message: err.response?.data?.message || 'Gagal memulai perbaikan'
      });
    }
  };

  const handleSubmitTindakan = async (e) => {
    e.preventDefault();
    if (!selectedTicket) return;

    if (!tindakanForm.tindakan.trim()) {
      setAlertBanner({
        show: true,
        type: 'error',
        message: 'Tindakan perbaikan yang dilakukan wajib dicatat'
      });
      return;
    }

    try {
      const payloadTindakan = `${tindakanForm.tindakan} [Komponen: ${tindakanForm.komponen_ditangani}${tindakanForm.penggantian_part ? ` - Penggantian Part: ${tindakanForm.nama_part_baru}` : ''}]`;

      await api.post(`/penanganan/${selectedTicket.id}/selesai-perbaikan`, {
        tindakan: payloadTindakan
      });

      setAlertBanner({
        show: true,
        type: 'success',
        message: `Tindakan perbaikan tersimpan! Tiket #${selectedTicket.id} diajukan ke Operator untuk verifikasi pemulihan.`
      });

      setIsActionModalOpen(false);
      setTindakanForm({
        waktu_mulai_perbaikan: new Date().toISOString().slice(0, 16),
        komponen_ditangani: 'Sensor Mold Part Detection',
        tindakan: '',
        penggantian_part: false,
        nama_part_baru: ''
      });
      fetchTickets();
    } catch (err) {
      setAlertBanner({
        show: true,
        type: 'error',
        message: err.response?.data?.message || 'Gagal menyimpan perbaikan'
      });
    }
  };

  const handleSaveRealisasiPM = (e) => {
    e.preventDefault();
    if (!selectedPm) return;

    setPmSchedules(prev => prev.map(p =>
      p.id === selectedPm.id ? { ...p, status: 'Selesai Direalisasikan' } : p
    ));

    setAlertBanner({
      show: true,
      type: 'success',
      message: `Realisasi PM untuk komponen "${selectedPm.komponen}" berhasil dicatat!`
    });

    setPmModalOpen(false);
    setSelectedPm(null);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* ---------------- HEADER BAR ---------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-husky-700 animate-pulse"></span>
            <h2 className="text-lg font-bold text-husky-950 tracking-tight">Halaman Kerja Teknisi Maintenance</h2>
          </div>
          <p className="text-xs text-husky-800/70 mt-0.5">
            Manajemen Tiket Gangguan Mesin Husky 7 & Realisasi Preventive Maintenance (PM)
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center space-x-2 bg-husky-50 p-1 rounded-2xl border border-husky-100">
          <button
            onClick={() => setActiveTab('kanban')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'kanban'
                ? 'bg-husky-700 text-white shadow-sm'
                : 'text-husky-900 hover:bg-husky-100'
            }`}
          >
            <Layers size={14} />
            <span>Tiket Gangguan ({ticketsDilaporkan.length + ticketsPerbaikan.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('pm')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'pm'
                ? 'bg-husky-700 text-white shadow-sm'
                : 'text-husky-900 hover:bg-husky-100'
            }`}
          >
            <Calendar size={14} />
            <span>Jadwal PM Sensor</span>
          </button>
        </div>
      </div>

      {/* Notification Banner */}
      {alertBanner.show && (
        <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-sm animate-in fade-in ${
          alertBanner.type === 'success'
            ? 'bg-husky-100 text-husky-950 border border-husky-300'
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

      {/* ---------------- TAB 1: KANBAN BOARD ---------------- */}
      {activeTab === 'kanban' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-husky-900">
              Alur BPMN 2.0: Dieskalasi ➔ Perbaikan Teknisi ➔ Verifikasi Pemulihan Operator
            </span>
            <button
              onClick={() => setViewMode(viewMode === 'kanban' ? 'table' : 'kanban')}
              className="px-3 py-1.5 bg-white border border-husky-100 rounded-xl text-husky-900 hover:bg-husky-50 font-bold transition"
            >
              Mode: {viewMode === 'kanban' ? 'Tabel' : 'Kanban'}
            </button>
          </div>

          {viewMode === 'kanban' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* KOLOM 1: DIESKALASI */}
              <div className="bg-husky-50/70 rounded-3xl p-4 border border-husky-100 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-husky-200">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                    <h3 className="text-xs font-bold text-husky-950 uppercase tracking-wider">
                      1. Dieskalasi ({ticketsDilaporkan.length})
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-800">
                    Menunggu Teknisi
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[580px] pr-1">
                  {ticketsDilaporkan.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      <CheckCircle2 size={30} className="mx-auto mb-2 text-husky-300" />
                      <span>Tidak ada gangguan dalam antrian eskalasi</span>
                    </div>
                  ) : (
                    ticketsDilaporkan.map((t) => (
                      <div
                        key={t.id}
                        className="bg-white p-4 rounded-2xl border border-husky-100 shadow-sm hover:shadow transition space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-bold text-husky-700">ID #{t.id}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                            {t.penanganan?.status || 'Dilaporkan'}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-husky-950 leading-tight">
                            {t.alarm?.nama_alarm || t.penyebab || 'Gangguan Mesin'}
                          </h4>
                          <p className="text-[11px] text-husky-800/70 mt-1">
                            Varian: <span className="font-semibold text-husky-950">{t.varian?.nama_varian || 'General'}</span>
                          </p>
                        </div>

                        {t.penanganan?.catatan_operator && (
                          <div className="p-2 bg-husky-50 rounded-xl text-[11px] text-husky-900 border border-husky-100">
                            <span className="font-bold text-husky-950 block">Operator:</span>
                            {t.penanganan.catatan_operator}
                          </div>
                        )}

                        <div className="pt-2 border-t border-husky-50 flex items-center justify-between">
                          <span className="text-[10px] font-mono text-husky-700/70">
                            {new Date(t.waktu_mulai).toLocaleTimeString('id-ID')} WIB
                          </span>
                          <button
                            onClick={() => handleMulaiPerbaikan(t)}
                            className="px-3 py-1.5 bg-husky-700 hover:bg-husky-800 text-white font-bold text-xs rounded-xl transition inline-flex items-center space-x-1"
                          >
                            <Play size={13} />
                            <span>Mulai Perbaikan</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* KOLOM 2: PERBAIKAN BERJALAN */}
              <div className="bg-husky-50/70 rounded-3xl p-4 border border-husky-100 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-husky-200">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    <h3 className="text-xs font-bold text-husky-950 uppercase tracking-wider">
                      2. Perbaikan Berjalan ({ticketsPerbaikan.length})
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Proses Teknisi
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[580px] pr-1">
                  {ticketsPerbaikan.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      <Clock size={30} className="mx-auto mb-2 text-husky-300" />
                      <span>Tidak ada perbaikan yang sedang berjalan</span>
                    </div>
                  ) : (
                    ticketsPerbaikan.map((t) => (
                      <div
                        key={t.id}
                        className="bg-white p-4 rounded-2xl border border-husky-300 shadow-sm space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-bold text-husky-700">ID #{t.id}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            Sedang Dikerjakan
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-husky-950 leading-tight">
                            {t.alarm?.nama_alarm || t.penyebab}
                          </h4>
                          <p className="text-[11px] text-husky-800/70 mt-0.5">
                            Teknisi: <span className="font-semibold text-husky-950">{t.penanganan?.teknisi?.nama || 'Saya'}</span>
                          </p>
                        </div>

                        <div className="pt-2 border-t border-husky-50 flex items-center justify-between">
                          <span className="text-[10px] text-amber-700 font-semibold flex items-center gap-1">
                            <Clock size={12} /> Sedang Ditangani
                          </span>
                          <button
                            onClick={() => {
                              setSelectedTicket(t);
                              setIsActionModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-husky-700 hover:bg-husky-800 text-white font-bold text-xs rounded-xl transition inline-flex items-center space-x-1"
                          >
                            <CheckSquare size={13} />
                            <span>Catat Tindakan</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* KOLOM 3: VERIFIKASI */}
              <div className="bg-husky-50/70 rounded-3xl p-4 border border-husky-100 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-husky-200">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-husky-700"></span>
                    <h3 className="text-xs font-bold text-husky-950 uppercase tracking-wider">
                      3. Verifikasi ({ticketsVerifikasi.length})
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-husky-100 text-husky-900 border border-husky-300">
                    Menunggu Operator
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[580px] pr-1">
                  {ticketsVerifikasi.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      <ShieldCheck size={30} className="mx-auto mb-2 text-husky-300" />
                      <span>Belum ada tiket yang menunggu verifikasi operator</span>
                    </div>
                  ) : (
                    ticketsVerifikasi.map((t) => (
                      <div
                        key={t.id}
                        className="bg-white p-4 rounded-2xl border border-husky-100 shadow-sm space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-bold text-husky-700">ID #{t.id}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-husky-100 text-husky-950 border border-husky-300">
                            Perbaikan Selesai
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-husky-950 leading-tight">
                            {t.alarm?.nama_alarm || t.penyebab}
                          </h4>
                          <p className="text-[11px] text-husky-800/80 mt-1">
                            Tindakan: <span className="italic">{t.penanganan?.tindakan}</span>
                          </p>
                        </div>

                        <div className="p-2.5 bg-husky-50 rounded-xl text-[11px] text-husky-900 flex items-center space-x-1.5 border border-husky-100">
                          <CheckCircle2 size={15} className="shrink-0 text-husky-700" />
                          <span>Notifikasi telah terkirim ke Operator pencatat.</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl shadow-sm border border-husky-100 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-husky-50 text-husky-950 uppercase font-bold border-b border-husky-100">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Waktu Masuk</th>
                    <th className="p-3">Varian</th>
                    <th className="p-3">Alarm / Gejala</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Tindakan Teknisi</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-husky-50">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-husky-50">
                      <td className="p-3 font-bold text-husky-950 font-mono">#{t.id}</td>
                      <td className="p-3 text-husky-800/70 font-mono">
                        {new Date(t.waktu_mulai).toLocaleString('id-ID')}
                      </td>
                      <td className="p-3 font-medium text-husky-950">{t.varian?.nama_varian || '-'}</td>
                      <td className="p-3 text-husky-900">{t.alarm?.nama_alarm || t.penyebab}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-husky-100 text-husky-950 border border-husky-300">
                          {t.penanganan?.status || 'Dilaporkan'}
                        </span>
                      </td>
                      <td className="p-3 text-husky-800/80 max-w-xs truncate">{t.penanganan?.tindakan || '-'}</td>
                      <td className="p-3 text-right">
                        {t.penanganan?.status === 'Dieskalasi' && (
                          <button
                            onClick={() => handleMulaiPerbaikan(t)}
                            className="px-2.5 py-1 bg-husky-700 text-white rounded-lg text-xs font-bold"
                          >
                            Mulai
                          </button>
                        )}
                        {t.penanganan?.status === 'Perbaikan' && (
                          <button
                            onClick={() => {
                              setSelectedTicket(t);
                              setIsActionModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-husky-700 text-white rounded-lg text-xs font-bold"
                          >
                            Catat Tindakan
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ---------------- TAB 2: JADWAL PM ---------------- */}
      {activeTab === 'pm' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-husky-100 gap-2">
              <div>
                <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider flex items-center gap-2">
                  <Calendar size={18} className="text-husky-700" />
                  Jadwal Preventive Maintenance (PM) Sensor Mold Husky 7
                </h3>
                <p className="text-xs text-husky-800/70">
                  Standar EN 13306 & Operations Engineering BoK untuk menurunkan probabilitas kegagalan sensor
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-husky-50 text-husky-950 uppercase font-bold border-b border-husky-100">
                  <tr>
                    <th className="p-3">Komponen Sensor / Mesin</th>
                    <th className="p-3">Interval Rutin</th>
                    <th className="p-3">Tanggal Rencana</th>
                    <th className="p-3">Instruksi PM</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Aksi Realisasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-husky-50">
                  {pmSchedules.map((pm) => (
                    <tr key={pm.id} className="hover:bg-husky-50">
                      <td className="p-3 font-bold text-husky-950">{pm.komponen}</td>
                      <td className="p-3 text-husky-800 font-mono">Tiap {pm.interval_hari} Hari</td>
                      <td className="p-3 font-mono font-semibold text-husky-900">{pm.tanggal_rencana}</td>
                      <td className="p-3 text-husky-800/80 text-[11px] max-w-sm">{pm.keterangan}</td>
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          pm.status === 'Selesai Direalisasikan'
                            ? 'bg-husky-100 text-husky-950 border border-husky-300'
                            : pm.status === 'Mendekati Jadwal'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                            : 'bg-husky-50 text-husky-900 border border-husky-100'
                        }`}>
                          {pm.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {pm.status !== 'Selesai Direalisasikan' ? (
                          <button
                            onClick={() => {
                              setSelectedPm(pm);
                              setPmModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-husky-700 hover:bg-husky-800 text-white rounded-xl font-bold transition shadow-sm"
                          >
                            Input Realisasi
                          </button>
                        ) : (
                          <span className="text-[11px] text-husky-700 font-semibold flex items-center justify-end gap-1">
                            <CheckCircle2 size={14} /> Terlaksana
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- MODAL CATAT TINDAKAN PERBAIKAN ---------------- */}
      {isActionModalOpen && selectedTicket && (
        <div className="fixed inset-0 bg-husky-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-husky-100">
            <div className="flex items-center justify-between pb-3 border-b border-husky-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-husky-100 text-husky-700 flex items-center justify-center">
                  <Wrench size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-husky-950">Form Catat Tindakan Perbaikan</h4>
                  <p className="text-[11px] text-husky-800/70">Tiket Downtime #{selectedTicket.id} - Mesin Husky 7</p>
                </div>
              </div>
              <button
                onClick={() => setIsActionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitTindakan} className="space-y-4 text-xs">
              <div className="p-3 bg-husky-50 rounded-2xl border border-husky-100">
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-husky-800/70 font-semibold">Alarm / Gejala:</span>
                  <span className="text-red-600 font-bold">{selectedTicket.alarm?.nama_alarm || selectedTicket.penyebab}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-husky-800/70 font-semibold">Varian Preform:</span>
                  <span className="text-husky-950 font-bold">{selectedTicket.varian?.nama_varian || '-'}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
                  Komponen yang Ditangani
                </label>
                <select
                  value={tindakanForm.komponen_ditangani}
                  onChange={(e) => setTindakanForm({ ...tindakanForm, komponen_ditangani: e.target.value })}
                  className="w-full p-2.5 bg-husky-50 border border-husky-100 rounded-xl focus:ring-2 focus:ring-husky-700 text-husky-950"
                >
                  <option value="Sensor Mold Part Detection">Sensor Mold Part Detection (Optik)</option>
                  <option value="Kabel & Bracket Sensor">Kabel Fleksibel & Bracket Alignment Sensor</option>
                  <option value="Sistem Clamping & Hidrolik">Sistem Clamping & Valve Hidrolik</option>
                  <option value="Take-out Robot Gripper">Take-out Robot Gripper & Proximity</option>
                  <option value="Komponen Lainnya">Komponen Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
                  Rincian Tindakan Perbaikan Teknis *
                </label>
                <textarea
                  value={tindakanForm.tindakan}
                  onChange={(e) => setTindakanForm({ ...tindakanForm, tindakan: e.target.value })}
                  placeholder="Contoh: Membersihkan debu PET pada lensa sensor dengan alkohol teknis, menyetel ulang baut bracket, kalibrasi jarak deteksi 15mm..."
                  rows={4}
                  required
                  className="w-full p-3 bg-husky-50 border border-husky-100 rounded-xl focus:ring-2 focus:ring-husky-700 leading-relaxed text-husky-950"
                />
              </div>

              <div className="p-3 bg-husky-50 rounded-2xl border border-husky-100 space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-husky-950">
                  <input
                    type="checkbox"
                    checked={tindakanForm.penggantian_part}
                    onChange={(e) => setTindakanForm({ ...tindakanForm, penggantian_part: e.target.checked })}
                  />
                  <span>Ada Penggantian Sparepart / Sensor Baru</span>
                </label>

                {tindakanForm.penggantian_part && (
                  <input
                    type="text"
                    value={tindakanForm.nama_part_baru}
                    onChange={(e) => setTindakanForm({ ...tindakanForm, nama_part_baru: e.target.value })}
                    placeholder="Masukkan nama part & nomor seri (misal: Banner Optical Sensor Q4X)"
                    className="w-full p-2 bg-white border border-husky-100 rounded-xl text-xs"
                  />
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-husky-100">
                <button
                  type="button"
                  onClick={() => setIsActionModalOpen(false)}
                  className="px-4 py-2 bg-husky-50 hover:bg-husky-100 text-husky-900 rounded-xl font-bold transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-husky-700 hover:bg-husky-800 text-white rounded-xl font-bold shadow-md transition flex items-center space-x-1.5"
                >
                  <Send size={14} />
                  <span>Selesaikan & Ajukan Verifikasi ke Operator</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- MODAL REALISASI PM ---------------- */}
      {pmModalOpen && selectedPm && (
        <div className="fixed inset-0 bg-husky-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-husky-100">
            <div className="flex items-center justify-between pb-3 border-b border-husky-100">
              <div>
                <h4 className="text-sm font-bold text-husky-950">Catat Realisasi PM</h4>
                <p className="text-[11px] text-husky-800/70">{selectedPm.komponen}</p>
              </div>
              <button
                onClick={() => setPmModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveRealisasiPM} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
                  Tanggal Realisasi
                </label>
                <input
                  type="date"
                  value={pmRealisasiForm.tanggal_realisasi}
                  onChange={(e) => setPmRealisasiForm({ ...pmRealisasiForm, tanggal_realisasi: e.target.value })}
                  className="w-full p-2.5 bg-husky-50 border border-husky-100 rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
                  Hasil Pemeriksaan Komponen
                </label>
                <select
                  value={pmRealisasiForm.hasil}
                  onChange={(e) => setPmRealisasiForm({ ...pmRealisasiForm, hasil: e.target.value })}
                  className="w-full p-2.5 bg-husky-50 border border-husky-100 rounded-xl"
                >
                  <option value="Baik & Kalibrasi OK">Baik & Kalibrasi OK</option>
                  <option value="Pembersihan Selesai">Pembersihan & Pengencangan Selesai</option>
                  <option value="Ada Penggantian Sparepart">Ada Penggantian Sparepart</option>
                  <option value="Perlu Monitoring Khusus">Perlu Monitoring Khusus Shift Depan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-husky-900 uppercase mb-1">
                  Tindak Lanjut & Temuan Inspeksi
                </label>
                <textarea
                  value={pmRealisasiForm.tindak_lanjut}
                  onChange={(e) => setPmRealisasiForm({ ...pmRealisasiForm, tindak_lanjut: e.target.value })}
                  placeholder="Catatan inspeksi fisik, hasil pengukuran sinyal sensor, kondisi kabel..."
                  rows={3}
                  className="w-full p-2.5 bg-husky-50 border border-husky-100 rounded-xl"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-husky-100">
                <button
                  type="button"
                  onClick={() => setPmModalOpen(false)}
                  className="px-4 py-2 bg-husky-50 hover:bg-husky-100 text-husky-900 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-husky-700 hover:bg-husky-800 text-white rounded-xl font-bold shadow-sm"
                >
                  Simpan Realisasi PM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeknisiPage;
