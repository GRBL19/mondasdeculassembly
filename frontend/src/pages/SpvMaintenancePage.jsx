import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import api from '../api/client';

const SpvMaintenancePage = () => {
  const [overview, setOverview] = useState({ checklists: [], schedules: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadOverview = async () => {
      try {
        const response = await api.get('/maintenance/overview');
        setOverview(response.data?.data || { checklists: [], schedules: [] });
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Gagal memuat data maintenance.');
      } finally {
        setLoading(false);
      }
    };
    loadOverview();
  }, []);

  return (
    <div className="space-y-6 font-sans">
      <h2 className="text-lg font-bold text-husky-950">Pemantauan Maintenance</h2>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {loading && <p className="text-sm text-husky-800/70">Memuat data...</p>}

      {!loading && !error && (
        <>
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck size={18} className="text-husky-700" />
              <h3 className="text-sm font-bold text-husky-950">Log Autonomous Maintenance</h3>
            </div>
            {overview.checklists.length === 0 ? (
              <p className="text-sm text-husky-800/70">Belum ada checklist AM yang disimpan.</p>
            ) : (
              <div className="overflow-x-auto bg-white border border-husky-100 rounded-xl">
                <table className="w-full text-left text-sm sm:text-xs">
                  <thead className="bg-husky-50 text-husky-900 uppercase">
                    <tr>
                      <th className="p-3">Waktu</th>
                      <th className="p-3">Operator</th>
                      <th className="p-3">Mesin</th>
                      <th className="p-3">Pemeriksaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-husky-50">
                    {overview.checklists.map(checklist => {
                      const completed = checklist.items.filter(item => item.hasil === 'OK').length;
                      return (
                        <tr key={checklist.id}>
                          <td className="p-3 whitespace-nowrap">{new Date(checklist.waktu).toLocaleString('id-ID')}</td>
                          <td className="p-3">{checklist.operator.nama}</td>
                          <td className="p-3">{checklist.mesin.nama_mesin}</td>
                          <td className="p-3">
                            <div className="space-y-1">
                              <span className="font-semibold">{completed}/{checklist.items.length} selesai</span>
                              {checklist.items.map(item => (
                                <div key={item.id} className="flex items-center gap-1.5 text-husky-800/80">
                                  <CheckCircle2 size={13} className={item.hasil === 'OK' ? 'text-husky-700' : 'text-slate-300'} />
                                  <span>{item.butir}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-bold text-husky-950">Preventive Maintenance</h3>
            {overview.schedules.length === 0 ? (
              <p className="text-sm text-husky-800/70">Belum ada jadwal PM.</p>
            ) : (
              <div className="overflow-x-auto bg-white border border-husky-100 rounded-xl">
                <table className="w-full text-left text-sm sm:text-xs">
                  <thead className="bg-husky-50 text-husky-900 uppercase">
                    <tr>
                      <th className="p-3">Komponen</th>
                      <th className="p-3">Interval</th>
                      <th className="p-3">Rencana</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Realisasi Terakhir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-husky-50">
                    {overview.schedules.map(schedule => (
                      <tr key={schedule.id}>
                        <td className="p-3">{schedule.komponen}</td>
                        <td className="p-3">Setiap {schedule.interval_hari} hari</td>
                        <td className="p-3">{new Date(schedule.tanggal_rencana).toLocaleDateString('id-ID')}</td>
                        <td className="p-3">{schedule.status}</td>
                        <td className="p-3">
                          {schedule.realisasi[0]
                            ? `${schedule.realisasi[0].teknisi.nama} · ${schedule.realisasi[0].hasil}`
                            : 'Belum direalisasikan'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default SpvMaintenancePage;
