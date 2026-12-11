import React, { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  RefreshCw,
  Wrench,
  X
} from 'lucide-react';

const getJakartaDate = () => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const part = name => parts.find(item => item.type === name).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};

const dateKey = value => String(value).slice(0, 10);

const statusClass = status => {
  if (status === 'Selesai') return 'border-[#83fd80] bg-[#83fd80]/30 text-neutral-900';
  if (status === 'Terlambat') return 'border-[#e71b40]/30 bg-[#e71b40]/10 text-[#e71b40]';
  if (status === 'Jatuh Tempo') return 'border-neutral-400 bg-neutral-200 text-neutral-900 font-bold';
  return 'border-neutral-200 bg-neutral-100 text-neutral-700';
};

const TeknisiPMPage = () => {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [saving, setSaving] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [form, setForm] = useState({
    tanggal_realisasi: getJakartaDate(),
    hasil: 'Baik',
    tindak_lanjut: '',
    komponen_diganti: ''
  });

  const fetchMaintenanceData = useCallback(async () => {
    setLoading(true);
    try {
      const scheduleResponse = await api.get('/maintenance/pm/jadwal');
      setSchedules(scheduleResponse.data?.data || []);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Gagal memuat jadwal PM.'
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMaintenanceData();
  }, [fetchMaintenanceData]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const count = new Date(year, month + 1, 0).getDate();
    return [
      ...Array(firstWeekday).fill(null),
      ...Array.from({ length: count }, (_, index) => index + 1)
    ];
  }, [calendarMonth]);

  const schedulesByDate = useMemo(() => schedules.reduce((grouped, schedule) => {
    const key = dateKey(schedule.tanggal_rencana);
    grouped[key] = grouped[key] || [];
    grouped[key].push(schedule);
    return grouped;
  }, {}), [schedules]);

  const openRealization = schedule => {
    setSelectedSchedule(schedule);
    setForm({
      tanggal_realisasi: getJakartaDate(),
      hasil: 'Baik',
      tindak_lanjut: '',
      komponen_diganti: ''
    });
  };

  const saveRealization = async event => {
    event.preventDefault();
    if (!selectedSchedule) return;
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/maintenance/pm/realisasi', {
        jadwal_id: selectedSchedule.id,
        ...form
      });
      setSelectedSchedule(null);
      setFeedback({ type: 'success', text: 'Realisasi PM tersimpan dan jadwal berikutnya dibuat.' });
      await fetchMaintenanceData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Gagal menyimpan realisasi PM.'
      });
    } finally {
      setSaving(false);
    }
  };

  const monthLabel = calendarMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6 font-sans">
      {feedback.text && (
        <div className={`rounded-xl border p-3.5 text-sm font-semibold ${
          feedback.type === 'success'
            ? 'border-[#83fd80] bg-[#83fd80]/20 text-neutral-900'
            : 'border-[#e71b40]/30 bg-[#e71b40]/5 text-[#e71b40]'
        }`}>
          {feedback.text}
        </div>
      )}

      <section className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <CalendarDays size={18} className="text-[#e71b40] shrink-0" />
              <span className="truncate">Preventive Maintenance Husky 7</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={fetchMaintenanceData}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 shrink-0"
            aria-label="Muat ulang jadwal PM"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)] gap-5">
          <div className="rounded-xl border border-neutral-200 p-3 sm:p-4">
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft size={18} />
              </button>
              <h3 className="text-sm font-bold capitalize text-neutral-900">{monthLabel}</h3>
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(day => (
                <div key={day} className="py-2 text-xs sm:text-[11px] font-bold uppercase text-neutral-400">{day}</div>
              ))}
              {calendarDays.map((day, index) => {
                if (!day) return <div key={`empty-${index}`} className="min-h-12 sm:min-h-16 rounded-lg bg-neutral-50/60" />;
                const key = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const daySchedules = schedulesByDate[key] || [];
                return (
                  <div key={key} className={`min-h-12 sm:min-h-16 rounded-lg border p-1 text-left ${
                    key === getJakartaDate() ? 'border-[#e71b40]/50 bg-[#e71b40]/5' : 'border-neutral-100'
                  }`}>
                    <span className="px-0.5 sm:px-1 text-xs sm:text-[11px] font-bold text-neutral-700">{day}</span>
                    <div className="mt-1 space-y-1">
                      {daySchedules.slice(0, 2).map(schedule => (
                        <div
                          key={schedule.id}
                          title={schedule.komponen}
                          className={`truncate rounded px-1 py-0.5 text-[9px] font-bold ${
                            schedule.status === 'Terlambat'
                              ? 'bg-[#e71b40]/10 text-[#e71b40]'
                              : schedule.status === 'Selesai'
                                ? 'bg-[#83fd80]/40 text-neutral-900'
                                : 'bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {schedule.komponen}
                        </div>
                      ))}
                      {daySchedules.length > 2 && <span className="px-1 text-[9px] text-neutral-500">+{daySchedules.length - 2}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-neutral-700">Status Jadwal</h3>
            {loading ? (
              <p className="py-6 text-center text-sm text-neutral-400">Memuat jadwal...</p>
            ) : schedules.length === 0 ? (
              <p className="py-6 text-center text-sm text-neutral-400">Belum ada jadwal PM.</p>
            ) : (
              <div className="max-h-[400px] xl:max-h-[340px] space-y-3 overflow-y-auto pr-1">
                {schedules.map(schedule => (
                  <div key={schedule.id} className="rounded-xl border border-neutral-100 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-neutral-900">{schedule.komponen}</p>
                      <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusClass(schedule.status)}`}>
                        {schedule.status}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span>Jatuh tempo {dateKey(schedule.tanggal_rencana)}</span>
                      <span>Interval {schedule.interval_hari} hari</span>
                    </div>
                    {schedule.status === 'Selesai' && schedule.realisasi?.[0] && (
                      <div className="mt-2 rounded-lg bg-[#fdfdff] p-2.5 text-xs text-neutral-600 border border-neutral-100">
                        <p className="font-bold text-neutral-800">
                          Hasil: {schedule.realisasi[0].hasil} · {dateKey(schedule.realisasi[0].tanggal_realisasi)}
                        </p>
                        {schedule.realisasi[0].tindak_lanjut && <p className="mt-1">{schedule.realisasi[0].tindak_lanjut}</p>}
                        {schedule.realisasi[0].komponen_diganti && (
                          <p className="mt-1">Komponen diganti: {schedule.realisasi[0].komponen_diganti}</p>
                        )}
                      </div>
                    )}
                    {schedule.status !== 'Selesai' && (
                      <button
                        type="button"
                        onClick={() => openRealization(schedule)}
                        className="mt-3 w-full sm:w-auto min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#e71b40] px-4 py-2 text-xs font-bold text-white hover:bg-[#be123c]"
                      >
                        <Wrench size={14} />
                        Input Realisasi PM
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {selectedSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-3 border-b border-neutral-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-neutral-900">Input Realisasi PM</h2>
                <p className="mt-1 text-sm text-neutral-500">{selectedSchedule.komponen}</p>
              </div>
              <button type="button" onClick={() => setSelectedSchedule(null)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:bg-neutral-100" aria-label="Tutup form">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={saveRealization} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-700">Tanggal Realisasi</span>
                <input
                  type="date"
                  required
                  value={form.tanggal_realisasi}
                  onChange={event => setForm(current => ({ ...current, tanggal_realisasi: event.target.value }))}
                  className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-700">Hasil Pemeriksaan / Kalibrasi</span>
                <select
                  value={form.hasil}
                  onChange={event => setForm(current => ({ ...current, hasil: event.target.value }))}
                  className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
                >
                  <option>Baik</option>
                  <option>Ada Penggantian</option>
                  <option>Perlu Monitoring</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-700">Tindak Lanjut / Hasil Kalibrasi</span>
                <textarea
                  rows={3}
                  maxLength={5000}
                  value={form.tindak_lanjut}
                  onChange={event => setForm(current => ({ ...current, tindak_lanjut: event.target.value }))}
                  placeholder="Catat tindakan perawatan dan hasil pengecekan."
                  className="w-full rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-700">Komponen yang Diganti (jika ada)</span>
                <input
                  type="text"
                  maxLength={5000}
                  value={form.komponen_diganti}
                  onChange={event => setForm(current => ({ ...current, komponen_diganti: event.target.value }))}
                  placeholder="Nama spare part atau komponen"
                  className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
                />
              </label>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSelectedSchedule(null)} className="w-full sm:w-auto min-h-[44px] rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-bold text-neutral-600 hover:bg-neutral-50">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#e71b40] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#be123c] disabled:opacity-50">
                  <CheckCircle2 size={16} />
                  {saving ? 'Menyimpan...' : 'Selesaikan PM'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeknisiPMPage;
