import React, { useEffect, useState } from 'react';
import api from '../api/client';

const AdminAuditPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const response = await api.get('/admin/audit/auth');
        setLogs(response.data?.data || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Gagal memuat log login/logout.');
      } finally {
        setLoading(false);
      }
    };
    loadLogs();
  }, []);

  return (
    <div className="space-y-5 font-sans">
      <h2 className="text-lg font-bold text-husky-950">Log Login dan Logout</h2>
      <section className="bg-white rounded-2xl border border-husky-100 p-5">
        {loading && <p className="text-sm text-husky-800/70">Memuat log...</p>}
        {error && <p className="text-sm text-red-700">{error}</p>}
        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-xs">
              <thead className="border-b border-husky-100 bg-husky-50 text-husky-900 uppercase">
                <tr>
                  <th className="p-3">Waktu</th>
                  <th className="p-3">Pengguna</th>
                  <th className="p-3">Aktivitas</th>
                  <th className="p-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-husky-50">
                {logs.length === 0 ? (
                  <tr><td colSpan={4} className="p-8 text-center text-husky-800/60">Belum ada log login/logout.</td></tr>
                ) : logs.map(log => (
                  <tr key={log.id}>
                    <td className="p-3 whitespace-nowrap">{new Date(log.waktu).toLocaleString('id-ID')}</td>
                    <td className="p-3">{log.user ? `${log.user.nama} (${log.user.username})` : 'Pengguna tidak tersedia'}</td>
                    <td className="p-3 font-semibold">{log.aksi}</td>
                    <td className="p-3">{log.keterangan || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminAuditPage;
