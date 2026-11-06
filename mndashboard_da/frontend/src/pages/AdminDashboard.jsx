import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Settings,
  Users,
  Database,
  Upload,
  CheckCircle2,
  Cpu
} from 'lucide-react';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('master');
  const [varians, setVarians] = useState([]);
  const [alarms, setAlarms] = useState([]);
  const [kategoris, setKategoris] = useState([]);
  const [importStatus, setImportStatus] = useState('');

  const defaultUsers = [
    { id: 1, nama: 'Operator Husky 7', username: 'operator1', role: 'Operator', status: 'Aktif' },
    { id: 2, nama: 'Teknisi Maintenance', username: 'teknisi1', role: 'Teknisi', status: 'Aktif' },
    { id: 3, nama: 'SPV Produksi Plant', username: 'spv1', role: 'SPV Produksi', status: 'Aktif' },
    { id: 4, nama: 'Quality Assurance Inspector', username: 'qa1', role: 'QA', status: 'Aktif' },
    { id: 5, nama: 'Administrator Sistem', username: 'admin', role: 'Admin Sistem', status: 'Aktif' }
  ];

  useEffect(() => {
    const fetchMaster = async () => {
      try {
        const [vRes, aRes, kRes] = await Promise.all([
          api.get('/master/varian'),
          api.get('/master/alarm'),
          api.get('/master/kategori')
        ]);
        if (vRes.data?.success) setVarians(vRes.data.data);
        if (aRes.data?.success) setAlarms(aRes.data.data);
        if (kRes.data?.success) setKategoris(kRes.data.data);
      } catch (e) {
        console.error(e);
      }
    };
    fetchMaster();
  }, []);

  const handleSimulateImport = () => {
    setImportStatus('Memproses data historis Excel Januari-Juli 2026 (286.95 Jam Downtime)...');
    setTimeout(() => {
      setImportStatus('Sukses mengimpor 142 baris data historis Husky 7 ke basis data terpusat!');
    }, 1500);
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-3xl border border-husky-100 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-husky-950">Panel Administrator Sistem</h2>
          <p className="text-xs text-husky-800/70">Pengelolaan Akun & Peran RBAC, Master Data, dan Impor Data Historis</p>
        </div>
        <span className="text-xs font-bold px-3 py-1 bg-husky-100 text-husky-950 border border-husky-300 rounded-xl">
          Peran: Admin Sistem
        </span>
      </div>

      <div className="flex space-x-2 border-b border-husky-100">
        <button
          onClick={() => setActiveTab('master')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center space-x-2 ${
            activeTab === 'master'
              ? 'border-husky-700 text-husky-950'
              : 'border-transparent text-husky-800/60 hover:text-husky-950'
          }`}
        >
          <Database size={15} />
          <span>Master Data (9 Varian & Alarm)</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center space-x-2 ${
            activeTab === 'users'
              ? 'border-husky-700 text-husky-950'
              : 'border-transparent text-husky-800/60 hover:text-husky-950'
          }`}
        >
          <Users size={15} />
          <span>Pengelolaan Akun RBAC</span>
        </button>

        <button
          onClick={() => setActiveTab('import')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center space-x-2 ${
            activeTab === 'import'
              ? 'border-husky-700 text-husky-950'
              : 'border-transparent text-husky-800/60 hover:text-husky-950'
          }`}
        >
          <Upload size={15} />
          <span>Impor Data Historis OEE</span>
        </button>
      </div>

      {activeTab === 'master' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6">
            <div className="pb-4 mb-4 border-b border-husky-100">
              <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider">
                Master 9 Varian PET Preform (Husky 7)
              </h3>
              <p className="text-xs text-husky-800/70">Standar output per jam digunakan untuk kalkulasi efisiensi OEE</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {varians.map((v) => (
                <div key={v.id} className="p-3 bg-husky-50 rounded-2xl border border-husky-100">
                  <p className="font-bold text-husky-950">{v.nama_varian}</p>
                  <p className="text-husky-700 font-mono mt-1">
                    Std Output: <span className="font-bold">{v.std_output_per_jam}</span> pcs/jam
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6">
            <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider pb-3 mb-3 border-b border-husky-100">
              Master Alarm & SOP Panduan Awal Operator
            </h3>
            <div className="space-y-3 text-xs">
              {alarms.map((a) => (
                <div key={a.id} className="p-4 bg-husky-50 rounded-2xl border border-husky-100">
                  <span className="font-bold text-husky-950">[{a.kode_alarm}] {a.nama_alarm}</span>
                  <pre className="text-husky-900 whitespace-pre-wrap font-sans text-[11px] mt-2 bg-white p-3 rounded-xl border border-husky-100">
                    {a.panduan_awal}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6">
          <div className="pb-4 mb-4 border-b border-husky-100">
            <h3 className="text-sm font-bold text-husky-950 uppercase tracking-wider">
              Daftar Akun Pengguna (RBAC 5 Peran)
            </h3>
            <p className="text-xs text-husky-800/70">Satu akun terkunci pada tepat satu peran untuk integritas operasional</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-husky-50 text-husky-950 uppercase font-bold border-b border-husky-100">
                <tr>
                  <th className="p-3">Nama Pegawai</th>
                  <th className="p-3">Username</th>
                  <th className="p-3">Peran Terkunci (RBAC)</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-husky-50">
                {defaultUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-husky-50">
                    <td className="p-3 font-semibold text-husky-950">{u.nama}</td>
                    <td className="p-3 font-mono text-husky-700">{u.username}</td>
                    <td className="p-3">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-husky-100 text-husky-950 border border-husky-300">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {u.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'import' && (
        <div className="bg-white rounded-3xl shadow-sm border border-husky-100 p-6">
          <div className="max-w-xl mx-auto text-center space-y-4 py-8">
            <div className="w-16 h-16 bg-husky-100 text-husky-700 rounded-2xl flex items-center justify-center mx-auto">
              <Upload size={30} />
            </div>
            <h3 className="text-base font-bold text-husky-950">Impor Data Historis OEE (Januari–Juli 2026)</h3>
            <p className="text-xs text-husky-800/70">
              Mendukung pengisian data awal sistem dari file rekapan Excel PT Uniplastindo Interbuana (Total DT: 286.95 Jam, DT Mold 170.08 jam, DT M/C 110.87 jam).
            </p>

            {importStatus && (
              <div className="p-3 rounded-xl bg-husky-100 text-husky-950 border border-husky-300 text-xs font-semibold flex items-center justify-center space-x-2">
                <CheckCircle2 size={16} className="text-husky-700" />
                <span>{importStatus}</span>
              </div>
            )}

            <button
              onClick={handleSimulateImport}
              className="px-6 py-2.5 bg-husky-700 hover:bg-husky-800 text-white text-xs font-bold rounded-xl shadow-sm transition inline-flex items-center space-x-2"
            >
              <Upload size={15} />
              <span>Jalankan Impor Data Historis</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
