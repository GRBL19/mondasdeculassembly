import React, { useState, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { getAlarmDisplayName, sanitizeAlarmText } from '../utils/alarmDisplay';
import AdminMaintenancePage from './AdminMaintenancePage';
import {
  Plus,
  Download
} from 'lucide-react';

const AdminDashboard = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const currentTab = location.pathname === '/admin/audit' ? 'audit' : searchParams.get('tab') || 'users';

  // 2. User Management State
  const [users, setUsers] = useState([
    { id: 1, nama: 'Operator Husky 7', username: 'operator1', role: 'Operator', aktif: true },
    { id: 2, nama: 'Teknisi Maintenance', username: 'teknisi1', role: 'Teknisi', aktif: true },
    { id: 3, nama: 'Production Supervisor Husky 7', username: 'spv1', role: 'Production Supervisor', aktif: true },
    { id: 4, nama: 'Administrator Sistem', username: 'admin', role: 'Admin Sistem', aktif: true }
  ]);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    nama: '',
    username: '',
    password: 'Husky7#Decul2026',
    role: 'Operator'
  });

  // 3. Master Data State
  const [masterCategory, setMasterCategory] = useState('varian');
  const [masterVarians, setMasterVarians] = useState([
    { id: 1, nama_varian: '17.0 GR Clear', std_output_per_jam: 3200 },
    { id: 2, nama_varian: '12.5 GR HY/HPP Clear', std_output_per_jam: 3600 },
    { id: 3, nama_varian: '9.12 GR SIPA Blue Aqua', std_output_per_jam: 4000 },
    { id: 4, nama_varian: '9.12 GR SIPA Clear', std_output_per_jam: 4000 },
    { id: 5, nama_varian: '24.8 GR Hypet Blue AWI', std_output_per_jam: 2800 },
    { id: 6, nama_varian: '24.8 GR Hypet Clear', std_output_per_jam: 2800 },
    { id: 7, nama_varian: '14 GR Hypet (UI-)', std_output_per_jam: 3400 },
    { id: 8, nama_varian: '24.8 GR Hypet Blue Aqua', std_output_per_jam: 2800 },
    { id: 9, nama_varian: '14.5 GR', std_output_per_jam: 3400 }
  ]);

  const [masterShifts, setMasterShifts] = useState([
    { id: 1, nama_shift: 'Shift 1 (Pagi)', jam_mulai: '07:00', jam_selesai: '15:00', target_output: 25600 },
    { id: 2, nama_shift: 'Shift 2 (Sore)', jam_mulai: '15:00', jam_selesai: '23:00', target_output: 25600 },
    { id: 3, nama_shift: 'Shift 3 (Malam)', jam_mulai: '23:00', jam_selesai: '07:00', target_output: 22400 }
  ]);

  // 4. Downtime Data Management State
  const [downtimeRecords, setDowntimeRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  // 5. Audit Log State
  const [auditLogs, setAuditLogs] = useState([
    { id: 101, waktu: '2026-11-04 14:22:10', user: 'admin', aksi: 'UPDATE', entitas: 'Downtime #102', keterangan: 'Koreksi administratif catatan waktu mulai downtime oleh Admin' },
    { id: 100, waktu: '2026-11-04 13:45:00', user: 'spv1', aksi: 'LOGIN', entitas: 'Auth', keterangan: 'Pengguna spv1 berhasil login dengan role Production Supervisor' },
    { id: 99, waktu: '2026-11-04 11:15:30', user: 'operator1', aksi: 'CREATE', entitas: 'Downtime', keterangan: 'Laporan downtime baru diinput: Alarm Mold Sensor Not Clear' },
    { id: 98, waktu: '2026-11-04 10:30:15', user: 'teknisi1', aksi: 'UPDATE', entitas: 'Penanganan #102', keterangan: 'Status diperbarui menjadi In Progress dan input root cause teknis' },
    { id: 97, waktu: '2026-11-04 09:00:00', user: 'qa1', aksi: 'CREATE', entitas: 'Inspeksi QC', keterangan: 'Inspeksi mutu preform pasca-restart status Passed' },
  ]);

  useEffect(() => {
    const fetchDts = async () => {
      try {
        const res = await api.get('/downtime?limit=50');
        if (res.data?.success) setDowntimeRecords(res.data.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDts();
  }, []);

  const handleToggleUserActive = (userId) => {
    setUsers(users.map(u => u.id === userId ? { ...u, aktif: !u.aktif } : u));
  };

  const handleResetPassword = (username) => {
    alert(`Password untuk pengguna ${username} telah direset menjadi 'Husky7#Decul2026'`);
  };

  const handleAddUser = (e) => {
    e.preventDefault();
    if (!newUserForm.username || !newUserForm.nama) return;
    const item = {
      id: Date.now(),
      nama: newUserForm.nama,
      username: newUserForm.username,
      role: newUserForm.role,
      aktif: true
    };
    setUsers([...users, item]);
    setShowAddUserModal(false);
    setNewUserForm({ nama: '', username: '', password: 'Husky7#Decul2026', role: 'Operator' });
    alert('Pengguna baru berhasil didaftarkan dengan RBAC terkunci!');
  };

  const handleExportAll = () => {
    const headers = ['ID', 'Waktu Mulai', 'Waktu Selesai', 'Varian', 'Kategori', 'Gejala/Alarm', 'Status', 'Durasi (Menit)'];
    const rows = downtimeRecords.map(d => [
      d.id,
      d.waktu_mulai,
      d.waktu_selesai || '-',
      `"${d.varian?.nama_varian || '-'}"`,
      `"${d.kategori?.nama || '-'}"`,
      `"${sanitizeAlarmText(d.penyebab || d.alarm?.nama_alarm || '-')}"`,
      d.penanganan?.status || 'Reported',
      d.durasi_menit || 0
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Master_Audit_Downtime_Husky7_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* HEADER UTAMA */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div>
          <h2 className="text-xl font-black text-neutral-900 tracking-tight">ADMINISTRATOR CONSOLE</h2>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 1. USER MANAGEMENT (RBAC 4 PERAN) */}
      {/* ============================================================== */}
      {currentTab === 'users' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-neutral-900">Manajemen Pengguna & Pengaturan Hak Akses (RBAC)</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowAddUserModal(true)}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-[#e71b40] hover:bg-[#be123c] text-[#fdfdff] font-bold text-sm sm:text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 shrink-0"
            >
              <Plus size={16} />
              <span>Tambah User Baru</span>
            </button>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {users.map((u) => (
              <div key={u.id} className="py-4 space-y-3 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-neutral-900">{u.nama}</h4>
                    <p className="text-xs font-mono font-semibold text-neutral-600 mt-0.5">@{u.username}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${
                    u.aktif ? 'bg-[#83fd80] text-neutral-950 border-[#83fd80]' : 'bg-[#fdfdff] text-[#e71b40] border-[#e71b40]'
                  }`}>
                    {u.aktif ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-neutral-100 text-neutral-800 border border-neutral-200">
                    {u.role}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleToggleUserActive(u.id)}
                    className="min-h-[44px] px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-semibold transition"
                  >
                    {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetPassword(u.username)}
                    className="min-h-[44px] px-3 py-2 bg-[#fdfdff] hover:bg-neutral-50 text-[#e71b40] rounded-xl text-xs font-semibold border border-[#e71b40] transition"
                  >
                    Reset Sandi
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Peran (Role Terkunci)</th>
                  <th className="py-3 px-4 text-center">Status Akun</th>
                  <th className="py-3 px-4 text-center">Aksi Manajemen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-neutral-50 transition">
                    <td className="py-3.5 px-4 font-bold text-neutral-900">
                      {u.nama}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-neutral-700">
                      {u.username}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-800 border border-neutral-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        u.aktif ? 'bg-[#83fd80] text-neutral-950 border-[#83fd80]' : 'bg-[#fdfdff] text-[#e71b40] border-[#e71b40]'
                      }`}>
                        {u.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center space-x-2">
                      <button
                        onClick={() => handleToggleUserActive(u.id)}
                        className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-[11px] font-semibold transition"
                      >
                        {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button
                        onClick={() => handleResetPassword(u.username)}
                        className="px-2.5 py-1 bg-[#fdfdff] hover:bg-neutral-50 text-[#e71b40] rounded-lg text-[11px] font-semibold border border-[#e71b40] transition"
                      >
                        Reset Sandi
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Modal Tambah User */}
          {showAddUserModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
              <div className="bg-[#fdfdff] rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-neutral-200">
                <h3 className="text-base font-bold text-neutral-900 mb-4">Tambah Pengguna Baru (RBAC)</h3>
                <form onSubmit={handleAddUser} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 uppercase mb-1.5">Nama Lengkap</label>
                    <input
                      type="text"
                      value={newUserForm.nama}
                      onChange={(e) => setNewUserForm({ ...newUserForm, nama: e.target.value })}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 uppercase mb-1.5">Username</label>
                    <input
                      type="text"
                      value={newUserForm.username}
                      onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                      placeholder="Contoh: operator2"
                      className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 uppercase mb-1.5">Peran Terkunci (Role)</label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="w-full min-h-[44px] px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-bold"
                    >
                      <option value="Operator">Operator</option>
                      <option value="Production Supervisor">Production Supervisor</option>
                      <option value="Teknisi">Teknisi</option>
                      <option value="Admin Sistem">Admin Sistem</option>
                    </select>
                  </div>
                  <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddUserModal(false)}
                      className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 border border-neutral-300 rounded-xl text-sm font-semibold text-neutral-700 hover:bg-neutral-100"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#e71b40] hover:bg-[#be123c] text-[#fdfdff] font-bold text-sm rounded-xl shadow-md"
                    >
                      Daftarkan User
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. MASTER DATA MANAGEMENT */}
      {/* ============================================================== */}
      {currentTab === 'master' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-neutral-900">Pengelolaan Master Data Referensi Sistem</h3>
            </div>

            <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setMasterCategory('varian')}
                className={`min-h-[44px] sm:min-h-[38px] px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold transition text-center ${
                  masterCategory === 'varian' ? 'bg-[#e71b40] text-[#fdfdff]' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                9 Varian
              </button>
              <button
                type="button"
                onClick={() => setMasterCategory('shift')}
                className={`min-h-[44px] sm:min-h-[38px] px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold transition text-center ${
                  masterCategory === 'shift' ? 'bg-[#e71b40] text-[#fdfdff]' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                Data Shift
              </button>
              <button
                type="button"
                onClick={() => setMasterCategory('mesin')}
                className={`min-h-[44px] sm:min-h-[38px] px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold transition text-center ${
                  masterCategory === 'mesin' ? 'bg-[#e71b40] text-[#fdfdff]' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                Husky 7
              </button>
            </div>
          </div>

          {masterCategory === 'varian' && (
            <>
              {/* Mobile Stacked Cards */}
              <div className="md:hidden divide-y divide-neutral-100">
                {masterVarians.map((v) => (
                  <div key={v.id} className="py-3.5 space-y-2 first:pt-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono text-neutral-500">#{v.id}</span>
                        <h4 className="text-sm font-bold text-neutral-900">{v.nama_varian}</h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#83fd80] text-neutral-950 border border-[#83fd80] shrink-0">
                        Aktif Diproduksi
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-[#e71b40]">
                      Standar Output: {v.std_output_per_jam.toLocaleString()} Pcs/Jam
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                    <tr>
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Nama Varian Preform</th>
                      <th className="py-3 px-4 text-center">Standar Output / Jam</th>
                      <th className="py-3 px-4">Status Produksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {masterVarians.map((v) => (
                      <tr key={v.id} className="hover:bg-neutral-50 transition">
                        <td className="py-3.5 px-4 font-mono text-neutral-500">#{v.id}</td>
                        <td className="py-3.5 px-4 font-bold text-neutral-900">{v.nama_varian}</td>
                        <td className="py-3.5 px-4 text-center font-extrabold text-[#e71b40]">
                          {v.std_output_per_jam.toLocaleString()} Pcs/Jam
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#83fd80] text-neutral-950 border border-[#83fd80]">
                            Aktif Diproduksi
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {masterCategory === 'shift' && (
            <>
              {/* Mobile Stacked Cards */}
              <div className="md:hidden divide-y divide-neutral-100">
                {masterShifts.map((s) => (
                  <div key={s.id} className="py-3.5 space-y-1.5 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-neutral-900">{s.nama_shift}</h4>
                      <span className="text-xs font-mono text-neutral-500">#{s.id}</span>
                    </div>
                    <div className="flex justify-between text-sm text-neutral-700">
                      <span>{s.jam_mulai} - {s.jam_selesai} WIB</span>
                      <strong className="text-neutral-900">{s.target_output.toLocaleString()} Pcs</strong>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                    <tr>
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Nama Shift</th>
                      <th className="py-3 px-4">Jam Operasional</th>
                      <th className="py-3 px-4 text-center">Standar Target Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {masterShifts.map((s) => (
                      <tr key={s.id} className="hover:bg-neutral-50 transition">
                        <td className="py-3.5 px-4 font-mono text-neutral-500">#{s.id}</td>
                        <td className="py-3.5 px-4 font-bold text-neutral-900">{s.nama_shift}</td>
                        <td className="py-3.5 px-4 font-semibold text-neutral-700">{s.jam_mulai} - {s.jam_selesai} WIB</td>
                        <td className="py-3.5 px-4 text-center font-extrabold text-neutral-900">{s.target_output.toLocaleString()} Pcs</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {masterCategory === 'mesin' && (
            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 text-sm space-y-2">
              <h4 className="font-bold text-neutral-900">Spesifikasi Mesin Terdaftar:</h4>
              <p><strong>Kode Mesin:</strong> HSK-07</p>
              <p><strong>Nama Mesin:</strong> Injection Molding Husky 7 (Plant Cikarang)</p>
              <p><strong>Kapasitas Clamping:</strong> 400 Ton</p>
              <p><strong>Jumlah Cavity Mold:</strong> Multi-Cavity Preform Tooling</p>
            </div>
          )}
        </div>
      )}

      {currentTab === 'maintenance' && <AdminMaintenancePage />}

      {/* ============================================================== */}
      {/* 4. DOWNTIME DATA MANAGEMENT (Audit & Koreksi Administratif) */}
      {/* ============================================================== */}
      {currentTab === 'downtime' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-neutral-900">Manajemen Data Downtime & Pemeriksaan Kelengkapan</h3>
            </div>

            <button
              type="button"
              onClick={handleExportAll}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-[#141416] hover:bg-neutral-800 text-[#fdfdff] font-bold text-sm sm:text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2 shrink-0"
            >
              <Download size={16} className="text-[#83fd80]" />
              <span>Ekspor Seluruh Log Downtime (CSV)</span>
            </button>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {downtimeRecords.slice(0, 15).map((d) => (
              <div key={d.id} className="py-4 space-y-2 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-bold text-[#e71b40]">#{d.id}</span>
                      <span className="text-xs text-neutral-500">{new Date(d.waktu_mulai).toLocaleTimeString('id-ID')} WIB</span>
                    </div>
                    <h4 className="text-sm font-bold text-neutral-900 mt-0.5">{d.varian?.nama_varian || '17.0 GR Clear'}</h4>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#83fd80] text-neutral-950 border border-[#83fd80] shrink-0">
                    {d.status_data || 'Valid'}
                  </span>
                </div>
                <p className="text-sm text-neutral-800 bg-[#fdfdff] p-2.5 rounded-xl border border-neutral-200">
                  {sanitizeAlarmText(d.penyebab || 'Alarm mold sensor')}
                </p>
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>{d.kategori?.nama || 'Sensor Mold'}</span>
                  <strong className="text-neutral-900">{d.durasi_menit ? `${d.durasi_menit} Menit` : '-'}</strong>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Waktu Mulai</th>
                  <th className="py-3 px-4">Varian</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Gejala / Alarm</th>
                  <th className="py-3 px-4 text-center">Status Data</th>
                  <th className="py-3 px-4 text-center">Durasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {downtimeRecords.slice(0, 15).map((d) => (
                  <tr key={d.id} className="hover:bg-neutral-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-[#e71b40]">#{d.id}</td>
                    <td className="py-3 px-4 text-neutral-600 whitespace-nowrap">{new Date(d.waktu_mulai).toLocaleTimeString('id-ID')} WIB</td>
                    <td className="py-3 px-4 font-bold text-neutral-900">{d.varian?.nama_varian || '17.0 GR Clear'}</td>
                    <td className="py-3 px-4 text-neutral-700">{d.kategori?.nama || 'Sensor Mold'}</td>
                    <td className="py-3 px-4 text-neutral-800 max-w-xs truncate">{sanitizeAlarmText(d.penyebab || 'Alarm mold sensor')}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#83fd80] text-neutral-950 border border-[#83fd80]">
                        {d.status_data || 'Valid'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-neutral-900">
                      {d.durasi_menit ? `${d.durasi_menit}m` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. SYSTEM MONITORING & AUDIT TRAIL */}
      {/* ============================================================== */}
      {currentTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-bold text-neutral-900">Audit Trail & Log Aktivitas Sistem</h3>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-neutral-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-4 space-y-2 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-neutral-500 block">{log.waktu}</span>
                    <span className="text-sm font-bold text-neutral-900">{log.user} · {log.entitas}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold shrink-0 ${
                    log.aksi === 'LOGIN' ? 'bg-neutral-100 text-neutral-800 border border-neutral-200' :
                    log.aksi === 'CREATE' ? 'bg-[#83fd80] text-neutral-950 border border-[#83fd80]' :
                    'bg-[#fdfdff] text-[#e71b40] border border-[#e71b40]'
                  }`}>
                    {log.aksi}
                  </span>
                </div>
                <p className="text-sm text-neutral-700 bg-[#fdfdff] p-2.5 rounded-xl border border-neutral-200">
                  {log.keterangan}
                </p>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4">Waktu (Timestamp)</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                  <th className="py-3 px-4">Entitas Terkait</th>
                  <th className="py-3 px-4">Keterangan Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-neutral-50 transition">
                    <td className="py-3.5 px-4 font-mono text-neutral-500 whitespace-nowrap">{log.waktu}</td>
                    <td className="py-3.5 px-4 font-bold text-neutral-900">{log.user}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.aksi === 'LOGIN' ? 'bg-neutral-100 text-neutral-800 border border-neutral-200' :
                        log.aksi === 'CREATE' ? 'bg-[#83fd80] text-neutral-950 border border-[#83fd80]' :
                        'bg-[#fdfdff] text-[#e71b40] border border-[#e71b40]'
                      }`}>
                        {log.aksi}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-neutral-800">{log.entitas}</td>
                    <td className="py-3.5 px-4 text-neutral-600 max-w-md">{log.keterangan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
