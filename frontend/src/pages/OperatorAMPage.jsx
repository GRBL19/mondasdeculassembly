import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { AlertTriangle, Check, CheckCircle2, ClipboardCheck, RefreshCw, Send, X } from 'lucide-react';

const getJakartaDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const part = name => parts.find(item => item.type === name).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};

const getCurrentShift = (date = new Date()) => {
  const hour = Number(new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    hourCycle: 'h23'
  }).format(date));
  if (hour >= 7 && hour < 15) return 'Shift 1';
  if (hour >= 15 && hour < 23) return 'Shift 2';
  return 'Shift 3';
};

const OperatorAMPage = () => {
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const today = getJakartaDate(currentTime);
  const shift = getCurrentShift(currentTime);
  const [items, setItems] = useState([]);
  const [answers, setAnswers] = useState({});
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const fetchChecklistData = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsResponse, historyResponse] = await Promise.all([
        api.get('/maintenance/am/items'),
        api.get('/maintenance/am/checklist', {
          params: { tanggal: today, shift, limit: 50 }
        })
      ]);
      const activeItems = itemsResponse.data?.data || [];
      setItems(activeItems);
      setAnswers(previous => {
        const next = {};
        activeItems.forEach(item => {
          next[item.id] = previous[item.id] || { hasil: 'OK', catatan: '' };
        });
        return next;
      });
      setHistory(historyResponse.data?.data || []);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Gagal memuat checklist AM dan riwayat shift.'
      });
    } finally {
      setLoading(false);
    }
  }, [shift, today]);

  useEffect(() => {
    fetchChecklistData();
  }, [fetchChecklistData]);

  const handleSubmit = async event => {
    event.preventDefault();
    setFeedback({ type: '', text: '' });
    if (history.length > 0) {
      setFeedback({ type: 'error', text: 'Checklist untuk shift ini sudah disimpan.' });
      return;
    }
    if (!items.length) {
      setFeedback({ type: 'error', text: 'Master butir AM belum tersedia. Hubungi Admin Sistem.' });
      return;
    }
    if (items.some(item => answers[item.id]?.hasil === 'NOK' && !answers[item.id]?.catatan?.trim())) {
      setFeedback({ type: 'error', text: 'Isi catatan singkat untuk setiap butir berstatus NOK.' });
      return;
    }

    setSaving(true);
    try {
      const response = await api.post('/maintenance/am/checklist', {
        shift,
        items: items.map(item => ({
          item_id: item.id,
          hasil: answers[item.id]?.hasil || 'OK',
          catatan: answers[item.id]?.catatan || ''
        }))
      });
      if (response.data?.data) setHistory(previous => [response.data.data, ...previous]);
      setFeedback({ type: 'success', text: 'Checklist AM berhasil disimpan.' });
      setAnswers(Object.fromEntries(items.map(item => [item.id, { hasil: 'OK', catatan: '' }])));
      try {
        const response = await api.get('/maintenance/am/checklist', {
          params: { tanggal: today, shift, limit: 50 }
        });
        setHistory(response.data?.data || []);
      } catch (error) {
        setFeedback({
          type: 'error',
          text: `Checklist tersimpan, tetapi riwayat gagal dimuat: ${error.response?.data?.message || 'periksa koneksi backend.'}`
        });
      }
    } catch (error) {
      if (error.response?.status === 409) await fetchChecklistData();
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Checklist AM gagal disimpan.'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <section className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <ClipboardCheck size={18} className="text-[#e71b40] shrink-0" />
              Autonomous Maintenance
            </h2>
            <p className="text-sm sm:text-xs text-neutral-500 mt-1">Pemeriksaan sensor Husky 7 sebelum mesin dijalankan.</p>
          </div>
          <span className="self-start sm:self-auto rounded-full bg-[#fdfdff] border border-neutral-200 px-3 py-1.5 text-xs font-bold text-neutral-700">
            {shift} · {today}
          </span>
        </div>

        {feedback.text && (
          <div className={`rounded-xl border p-3.5 text-sm font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'border-[#83fd80] bg-[#83fd80]/20 text-neutral-900'
              : 'border-[#e71b40]/30 bg-[#e71b40]/5 text-[#e71b40]'
          }`}>
            {feedback.type === 'success' ? <CheckCircle2 size={18} className="shrink-0" /> : <AlertTriangle size={18} className="shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!loading && history.length > 0 && (
            <p className="rounded-xl border border-[#83fd80] bg-[#83fd80]/20 p-3.5 text-sm font-semibold text-neutral-900">
              Checklist untuk shift ini sudah disimpan. Pengisian berikutnya tersedia pada shift selanjutnya.
            </p>
          )}
          {loading ? (
            <p className="py-6 text-center text-sm text-neutral-500">Memuat butir pemeriksaan...</p>
          ) : items.length === 0 ? (
            <p className="rounded-xl border border-[#e71b40]/30 bg-[#e71b40]/5 p-4 text-sm text-[#e71b40]">
              Belum ada butir AM aktif. Minta Admin Sistem mengelola Master Maintenance terlebih dahulu.
            </p>
          ) : (
            <div className="space-y-3">
              {items.map(item => {
                const answer = answers[item.id] || { hasil: 'OK', catatan: '' };
                return (
                  <div key={item.id} className="rounded-xl border border-neutral-200 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-neutral-900">{item.butir}</h3>
                        {item.deskripsi && <p className="text-xs text-neutral-500 mt-1">{item.deskripsi}</p>}
                      </div>
                      <div className="grid grid-cols-2 sm:inline-flex gap-2 shrink-0">
                        {[
                          { result: 'OK', Icon: Check },
                          { result: 'NOK', Icon: X }
                        ].map(({ result, Icon }) => {
                          const active = answer.hasil === result;
                          return (
                            <button
                              key={result}
                              type="button"
                              title={result}
                              aria-label={`${result} untuk ${item.butir}`}
                              aria-pressed={active}
                              disabled={history.length > 0}
                              onClick={() => setAnswers(current => ({
                                ...current,
                                [item.id]: { ...current[item.id], hasil: result }
                              }))}
                              className={`flex min-h-[44px] sm:w-auto px-4 sm:px-3.5 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                result === 'OK'
                                  ? active ? 'bg-[#83fd80] text-neutral-900 shadow-sm' : 'bg-[#83fd80]/25 text-neutral-800 hover:bg-[#83fd80]/50'
                                  : active ? 'bg-[#e71b40] text-white shadow-sm' : 'bg-[#e71b40]/15 text-[#e71b40] hover:bg-[#e71b40]/30'
                              }`}
                            >
                              <Icon size={16} />
                              <span>{result}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {answer.hasil === 'NOK' && (
                      <input
                        type="text"
                        value={answer.catatan}
                        disabled={history.length > 0}
                        onChange={event => setAnswers(current => ({
                          ...current,
                          [item.id]: { ...current[item.id], catatan: event.target.value }
                        }))}
                        maxLength={255}
                        placeholder="Catatan singkat temuan, mis. sensor bergeser atau kabel longgar"
                        className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#fdfdff] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e71b40]"
                        required
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={loading || saving || !items.length || history.length > 0}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#e71b40] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#be123c] disabled:opacity-50"
            >
              <Send size={16} />
              {saving ? 'Menyimpan...' : 'Simpan Checklist'}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 p-4 sm:p-5">
          <div>
            <h2 className="text-base sm:text-sm font-bold text-neutral-900">Riwayat Checklist Shift Berjalan</h2>
            <p className="text-xs text-neutral-500 mt-1">{shift} · {today}</p>
          </div>
          <button
            type="button"
            onClick={fetchChecklistData}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 shrink-0"
            aria-label="Muat ulang checklist"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {/* Mobile Stacked Cards */}
        <div className="md:hidden divide-y divide-neutral-100">
          {!loading && history.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-neutral-400">Belum ada checklist pada shift ini.</div>
          ) : history.map(checklist => (
            <div key={checklist.id} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-neutral-500 block">
                    {new Date(checklist.waktu).toLocaleTimeString('id-ID', {
                      timeZone: 'Asia/Jakarta',
                      hour: '2-digit',
                      minute: '2-digit'
                    })} WIB
                  </span>
                  <span className="text-sm font-bold text-neutral-900">
                    {checklist.operator?.nama || checklist.operator?.username}
                  </span>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-xs font-bold shrink-0 ${
                  checklist.status === 'OK'
                    ? 'border-[#83fd80] bg-[#83fd80]/30 text-neutral-900'
                    : 'border-[#e71b40]/30 bg-[#e71b40]/5 text-[#e71b40]'
                }`}>
                  {checklist.status}
                </span>
              </div>
              <ul className="space-y-1.5 bg-[#fdfdff] p-3 rounded-xl border border-neutral-200 text-sm">
                {checklist.items?.map(item => (
                  <li key={item.id} className={item.hasil === 'NOK' ? 'text-[#e71b40]' : 'text-neutral-700'}>
                    <span className="font-bold">{item.hasil}</span> · {item.butir}
                    {item.catatan && <span className="block pl-1 text-xs text-neutral-500 mt-0.5">{item.catatan}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-600 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Operator</th>
                <th className="px-4 py-3">Hasil Butir</th>
                <th className="px-4 py-3">Status Checklist</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {!loading && history.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-neutral-400">Belum ada checklist pada shift ini.</td></tr>
              ) : history.map(checklist => (
                <tr key={checklist.id} className="align-top">
                  <td className="px-4 py-3 whitespace-nowrap text-neutral-700">
                    {new Date(checklist.waktu).toLocaleTimeString('id-ID', {
                      timeZone: 'Asia/Jakarta',
                      hour: '2-digit',
                      minute: '2-digit'
                    })} WIB
                  </td>
                  <td className="px-4 py-3 text-neutral-700">{checklist.operator?.nama || checklist.operator?.username}</td>
                  <td className="px-4 py-3">
                    <ul className="space-y-1">
                      {checklist.items?.map(item => (
                        <li key={item.id} className={item.hasil === 'NOK' ? 'text-[#e71b40]' : 'text-neutral-700'}>
                          <span className="font-bold">{item.hasil}</span> · {item.butir}
                          {item.catatan && <span className="block pl-1 text-[10px] text-neutral-500">{item.catatan}</span>}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      checklist.status === 'OK'
                        ? 'border-[#83fd80] bg-[#83fd80]/30 text-neutral-900'
                        : 'border-[#e71b40]/30 bg-[#e71b40]/5 text-[#e71b40]'
                    }`}>
                      {checklist.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default OperatorAMPage;
