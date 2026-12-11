import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { CalendarPlus, Check, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';

const dateKey = value => String(value).slice(0, 10);

const statusClass = status => {
  if (status === 'Selesai') return 'border-[#83fd80] bg-[#83fd80]/30 text-neutral-900';
  if (status === 'Terlambat') return 'border-[#e71b40]/30 bg-[#e71b40]/10 text-[#e71b40]';
  if (status === 'Jatuh Tempo') return 'border-neutral-400 bg-neutral-200 text-neutral-900 font-bold';
  return 'border-neutral-200 bg-neutral-100 text-neutral-700';
};

const AdminMaintenancePage = () => {
  const [items, setItems] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [itemForm, setItemForm] = useState({ butir: '', deskripsi: '' });
  const [scheduleForm, setScheduleForm] = useState({
    komponen: '',
    interval_hari: '7',
    tanggal_rencana: ''
  });
  const [editingItem, setEditingItem] = useState(null);
  const [editingSchedule, setEditingSchedule] = useState(null);

  const fetchMaintenanceMasters = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsResponse, scheduleResponse] = await Promise.all([
        api.get('/maintenance/am/items', { params: { all: true } }),
        api.get('/maintenance/pm/jadwal')
      ]);
      setItems(itemsResponse.data?.data || []);
      setSchedules(scheduleResponse.data?.data || []);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Gagal memuat master maintenance.'
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMaintenanceMasters();
  }, [fetchMaintenanceMasters]);

  const createItem = async event => {
    event.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/maintenance/am/items', itemForm);
      setItemForm({ butir: '', deskripsi: '' });
      setFeedback({ type: 'success', text: 'Master butir AM berhasil ditambahkan.' });
      await fetchMaintenanceMasters();
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Gagal menambahkan butir AM.' });
    } finally {
      setSaving(false);
    }
  };

  const saveItem = async event => {
    event.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    try {
      await api.put(`/maintenance/am/items/${editingItem.id}`, editingItem);
      setEditingItem(null);
      setFeedback({ type: 'success', text: 'Master butir AM berhasil diperbarui.' });
      await fetchMaintenanceMasters();
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Gagal memperbarui butir AM.' });
    } finally {
      setSaving(false);
    }
  };

  const disableItem = async item => {
    if (!window.confirm(`Nonaktifkan butir "${item.butir}"? Riwayat checklist lama tetap disimpan.`)) return;
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/maintenance/am/items/${item.id}`);
      setFeedback({ type: 'success', text: 'Butir AM dinonaktifkan.' });
      await fetchMaintenanceMasters();
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Gagal menonaktifkan butir AM.' });
    }
  };

  const createSchedule = async event => {
    event.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/maintenance/pm/jadwal', {
        ...scheduleForm,
        interval_hari: Number(scheduleForm.interval_hari)
      });
      setScheduleForm({ komponen: '', interval_hari: '7', tanggal_rencana: '' });
      setFeedback({ type: 'success', text: 'Jadwal PM berhasil dibuat.' });
      await fetchMaintenanceMasters();
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Gagal membuat jadwal PM.' });
    } finally {
      setSaving(false);
    }
  };

  const saveSchedule = async event => {
    event.preventDefault();
    if (!editingSchedule) return;
    setSaving(true);
    try {
      await api.put(`/maintenance/pm/jadwal/${editingSchedule.id}`, {
        komponen: editingSchedule.komponen,
        interval_hari: Number(editingSchedule.interval_hari),
        tanggal_rencana: editingSchedule.tanggal_rencana
      });
      setEditingSchedule(null);
      setFeedback({ type: 'success', text: 'Jadwal PM berhasil diperbarui.' });
      await fetchMaintenanceMasters();
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Gagal memperbarui jadwal PM.' });
    } finally {
      setSaving(false);
    }
  };

  const deleteSchedule = async schedule => {
    if (!window.confirm(`Hapus jadwal PM "${schedule.komponen}"?`)) return;
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/maintenance/pm/jadwal/${schedule.id}`);
      setFeedback({ type: 'success', text: 'Jadwal PM berhasil dihapus.' });
      await fetchMaintenanceMasters();
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Gagal menghapus jadwal PM.' });
    }
  };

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

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-neutral-900">Master Butir Autonomous Maintenance</h2>
          </div>
          <button type="button" onClick={fetchMaintenanceMasters} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 shrink-0" aria-label="Muat ulang master">
            <RefreshCw size={18} />
          </button>
        </div>

        <form onSubmit={createItem} className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1.2fr_auto]">
          <input
            type="text"
            required
            maxLength={100}
            value={itemForm.butir}
            onChange={event => setItemForm(current => ({ ...current, butir: event.target.value }))}
            placeholder="Nama butir pemeriksaan"
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
          />
          <input
            maxLength={255}
            value={itemForm.deskripsi}
            onChange={event => setItemForm(current => ({ ...current, deskripsi: event.target.value }))}
            placeholder="Petunjuk pemeriksaan (opsional)"
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
          />
          <button type="submit" disabled={saving} className="w-full md:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#e71b40] px-4 py-2.5 text-sm sm:text-xs font-bold text-white hover:bg-[#be123c] disabled:opacity-50">
            <Plus size={16} /> Tambah Butir
          </button>
        </form>

        {/* Mobile Stacked Cards */}
        <div className="md:hidden divide-y divide-neutral-100">
          {!loading && items.length === 0 ? (
            <div className="py-7 text-center text-sm text-neutral-400">Belum ada master butir AM.</div>
          ) : items.map(item => (
            <div key={item.id} className="py-3.5 space-y-2 first:pt-0">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-neutral-900">{item.butir}</h4>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  item.aktif ? 'bg-[#83fd80]/30 text-neutral-900' : 'bg-neutral-100 text-neutral-500'
                }`}>{item.aktif ? 'Aktif' : 'Nonaktif'}</span>
              </div>
              <p className="text-xs text-neutral-600">{item.deskripsi || '-'}</p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button type="button" onClick={() => setEditingItem({ ...item })} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 hover:text-[#e71b40]" aria-label="Ubah butir">
                  <Pencil size={16} />
                </button>
                {item.aktif && (
                  <button type="button" onClick={() => disableItem(item)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-[#e71b40]/10 hover:text-[#e71b40]" aria-label="Nonaktifkan butir">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-600 uppercase tracking-wider">
              <tr><th className="px-4 py-3">Butir Pemeriksaan</th><th className="px-4 py-3">Deskripsi</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {!loading && items.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-7 text-center text-neutral-400">Belum ada master butir AM.</td></tr>
              ) : items.map(item => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-bold text-neutral-900">{item.butir}</td>
                  <td className="px-4 py-3 text-neutral-600">{item.deskripsi || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      item.aktif ? 'bg-[#83fd80]/30 text-neutral-900' : 'bg-neutral-100 text-neutral-500'
                    }`}>{item.aktif ? 'Aktif' : 'Nonaktif'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setEditingItem({ ...item })} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-[#e71b40]" aria-label="Ubah butir">
                        <Pencil size={14} />
                      </button>
                      {item.aktif && (
                        <button type="button" onClick={() => disableItem(item)} className="rounded-lg p-2 text-neutral-500 hover:bg-[#e71b40]/10 hover:text-[#e71b40]" aria-label="Nonaktifkan butir">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm space-y-5">
        <div className="border-b border-neutral-100 pb-4">
          <h2 className="text-base font-bold text-neutral-900">Manajemen Jadwal & Interval PM</h2>
        </div>

        <form onSubmit={createSchedule} className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-neutral-600">Komponen</span>
            <input
              type="text"
              required
              maxLength={100}
              autoComplete="off"
              value={scheduleForm.komponen}
              onChange={event => setScheduleForm(current => ({ ...current, komponen: event.target.value }))}
              placeholder="Isi nama komponen"
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-neutral-600">Interval (hari)</span>
            <input
              type="number"
              min="1"
              required
              value={scheduleForm.interval_hari}
              onChange={event => setScheduleForm(current => ({ ...current, interval_hari: event.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-neutral-600">Tanggal Rencana</span>
            <input
              type="date"
              required
              value={scheduleForm.tanggal_rencana}
              onChange={event => setScheduleForm(current => ({ ...current, tanggal_rencana: event.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
            />
          </label>
          <div className="flex items-end">
            <button type="submit" disabled={saving} className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#e71b40] px-4 py-2.5 text-sm sm:text-xs font-bold text-white hover:bg-[#be123c] disabled:opacity-50">
              <CalendarPlus size={16} /> Buat Jadwal
            </button>
          </div>
        </form>

        {/* Mobile Stacked Cards */}
        <div className="md:hidden divide-y divide-neutral-100">
          {!loading && schedules.length === 0 ? (
            <div className="py-7 text-center text-sm text-neutral-400">Belum ada jadwal PM. Buat jadwal untuk komponen kritis di atas.</div>
          ) : schedules.map(schedule => (
            <div key={schedule.id} className="py-3.5 space-y-2 first:pt-0">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-neutral-900">{schedule.komponen}</h4>
                <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusClass(schedule.status)}`}>
                  {schedule.status}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-600">
                <span>Jadwal: <strong className="text-neutral-900">{dateKey(schedule.tanggal_rencana)}</strong></span>
                <span>Interval: {schedule.interval_hari} hari</span>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                {schedule.status === 'Selesai' ? (
                  <span className="inline-flex items-center gap-1 text-xs text-neutral-400"><Check size={14} /> Riwayat</span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditingSchedule({
                        ...schedule,
                        tanggal_rencana: dateKey(schedule.tanggal_rencana)
                      })}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 hover:text-[#e71b40]"
                      aria-label="Ubah jadwal PM"
                    >
                      <Pencil size={16} />
                    </button>
                    <button type="button" onClick={() => deleteSchedule(schedule)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-[#e71b40]/10 hover:text-[#e71b40]" aria-label="Hapus jadwal PM">
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-600 uppercase tracking-wider">
              <tr><th className="px-4 py-3">Komponen</th><th className="px-4 py-3">Jadwal</th><th className="px-4 py-3">Interval</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {!loading && schedules.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-7 text-center text-neutral-400">Belum ada jadwal PM. Buat jadwal untuk komponen kritis di atas.</td></tr>
              ) : schedules.map(schedule => (
                <tr key={schedule.id}>
                  <td className="px-4 py-3 font-bold text-neutral-900">{schedule.komponen}</td>
                  <td className="px-4 py-3 text-neutral-700">{dateKey(schedule.tanggal_rencana)}</td>
                  <td className="px-4 py-3 text-neutral-700">{schedule.interval_hari} hari</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusClass(schedule.status)}`}>
                      {schedule.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {schedule.status === 'Selesai' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-neutral-400"><Check size={12} /> Riwayat</span>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingSchedule({
                            ...schedule,
                            tanggal_rencana: dateKey(schedule.tanggal_rencana)
                          })}
                          className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-[#e71b40]"
                          aria-label="Ubah jadwal PM"
                        >
                          <Pencil size={14} />
                        </button>
                        <button type="button" onClick={() => deleteSchedule(schedule)} className="rounded-lg p-2 text-neutral-500 hover:bg-[#e71b40]/10 hover:text-[#e71b40]" aria-label="Hapus jadwal PM">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {(editingItem || editingSchedule) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          {editingItem ? (
            <form onSubmit={saveItem} className="w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 rounded-2xl bg-white p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h2 className="text-base font-bold text-neutral-900">Ubah Master Butir AM</h2>
                <button type="button" onClick={() => setEditingItem(null)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:bg-neutral-100"><X size={20} /></button>
              </div>
              <label className="block text-xs font-bold text-neutral-700">Nama Butir
                <input required maxLength={100} value={editingItem.butir} onChange={event => setEditingItem(current => ({ ...current, butir: event.target.value }))} className="mt-1.5 w-full min-h-[44px] rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#e71b40]" />
              </label>
              <label className="block text-xs font-bold text-neutral-700">Deskripsi
                <textarea rows={2} maxLength={255} value={editingItem.deskripsi || ''} onChange={event => setEditingItem(current => ({ ...current, deskripsi: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#e71b40]" />
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-700 py-1">
                <input type="checkbox" checked={editingItem.aktif} onChange={event => setEditingItem(current => ({ ...current, aktif: event.target.checked }))} className="h-4 w-4 accent-[#e71b40]" />
                Butir aktif
              </label>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button type="button" onClick={() => setEditingItem(null)} className="w-full sm:w-auto min-h-[44px] rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-bold text-neutral-600">Batal</button>
                <button type="submit" disabled={saving} className="w-full sm:w-auto min-h-[44px] rounded-xl bg-[#e71b40] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Simpan</button>
              </div>
            </form>
          ) : (
            <form onSubmit={saveSchedule} className="w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 rounded-2xl bg-white p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-neutral-900">Ubah Jadwal PM</h2>
                  <p className="mt-1 text-xs text-neutral-500">ID Jadwal #{editingSchedule.id}</p>
                </div>
                <button type="button" onClick={() => setEditingSchedule(null)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:bg-neutral-100"><X size={20} /></button>
              </div>
              <label className="block text-xs font-bold text-neutral-700">Komponen
                <input required maxLength={100} value={editingSchedule.komponen} onChange={event => setEditingSchedule(current => ({ ...current, komponen: event.target.value }))} className="mt-1.5 w-full min-h-[44px] rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#e71b40]" />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-neutral-700">Interval (hari)
                  <input type="number" min="1" required value={editingSchedule.interval_hari} onChange={event => setEditingSchedule(current => ({ ...current, interval_hari: event.target.value }))} className="mt-1.5 w-full min-h-[44px] rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#e71b40]" />
                </label>
                <label className="block text-xs font-bold text-neutral-700">Tanggal Rencana
                  <input type="date" required value={editingSchedule.tanggal_rencana} onChange={event => setEditingSchedule(current => ({ ...current, tanggal_rencana: event.target.value }))} className="mt-1.5 w-full min-h-[44px] rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#e71b40]" />
                </label>
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button type="button" onClick={() => setEditingSchedule(null)} className="w-full sm:w-auto min-h-[44px] rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-bold text-neutral-600">Batal</button>
                <button type="submit" disabled={saving} className="w-full sm:w-auto min-h-[44px] rounded-xl bg-[#e71b40] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Simpan Jadwal</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminMaintenancePage;
