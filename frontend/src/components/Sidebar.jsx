import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Clock,
  Wrench,
  BarChart3,
  FileSpreadsheet,
  Settings,
  ClipboardCheck,
  AlertOctagon,
  ShieldCheck,
  Cpu,
  Layers
} from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();
  const currentRole = user?.role;

  // Navigasi menu disesuaikan dengan 5 peran
  const menuConfig = [
    {
      role: 'Operator',
      items: [
        { label: 'Catat Downtime', path: '/operator', icon: AlertOctagon, desc: 'Input downtime & alarm' },
        { label: 'Checklist AM Sensor', path: '/operator#am', icon: ClipboardCheck, desc: 'Pemeriksaan dasar sensor' },
      ]
    },
    {
      role: 'Teknisi',
      items: [
        { label: 'Penanganan Gangguan', path: '/teknisi', icon: Wrench, desc: 'Eskalasi & perbaikan' },
        { label: 'Realisasi PM', path: '/teknisi#pm', icon: Clock, desc: 'Preventive maintenance' },
      ]
    },
    {
      role: 'SPV Produksi',
      items: [
        { label: 'Executive Dashboard', path: '/spv', icon: BarChart3, desc: 'OEE & downtime monitoring' },
        { label: 'Validasi Data Anomali', path: '/spv#validasi', icon: ShieldCheck, desc: 'Verifikasi catatan data' },
      ]
    },
    {
      role: 'QA',
      items: [
        { label: 'Laporan & Ekspor Data', path: '/qa', icon: FileSpreadsheet, desc: 'Laporan downtime OEE' },
      ]
    },
    {
      role: 'Admin Sistem',
      items: [
        { label: 'Kelola Master & User', path: '/admin', icon: Settings, desc: 'User, varian, alarm & mesin' },
      ]
    }
  ];

  return (
    <aside className="w-64 bg-husky-950 text-husky-100 flex flex-col shrink-0 border-r border-husky-800 select-none font-sans">
      {/* Brand Header */}
      <div className="p-5 border-b border-husky-800 flex items-center space-x-3 bg-husky-900/50">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-husky-700 to-husky-300 flex items-center justify-center text-husky-950 shadow-md">
          <Cpu size={22} className="stroke-[2.5]" />
        </div>
        <div>
          <h1 className="font-bold text-husky-100 text-sm tracking-tight leading-tight">HUSKY 7 MONITOR</h1>
          <p className="text-[10px] text-husky-300 uppercase tracking-wider font-semibold">PT Uniplastindo Interbuana</p>
        </div>
      </div>

      {/* Role Navigation */}
      <div className="flex-1 py-4 px-3 space-y-6 overflow-y-auto">
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-husky-300/80">
              Peran: {currentRole}
            </span>
          </div>

          <div className="space-y-1">
            {menuConfig
              .find(m => m.role === currentRole)?.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.label}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                        isActive
                          ? 'bg-husky-700 text-white font-bold shadow-md shadow-husky-950/40'
                          : 'text-husky-100/90 hover:bg-husky-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon size={18} />
                    <div className="flex-1">
                      <p className="leading-tight">{item.label}</p>
                      <p className="text-[10px] text-husky-300 opacity-80">{item.desc}</p>
                    </div>
                  </NavLink>
                );
              })}
          </div>
        </div>

        {/* Info Standar Keteknikan ISO */}
        <div className="pt-4 border-t border-husky-800/80 px-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-husky-300/70 block mb-2">
            Standar Acuan Sistem
          </span>
          <div className="space-y-1.5 text-[11px] text-husky-100/80">
            <div className="flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-husky-300"></span>
              <span>ISO 22400-2 (KPI OEE)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-husky-100"></span>
              <span>Target Efisiensi: 92%</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-husky-300"></span>
              <span>BPMN 2.0 Penanganan</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-husky-800 bg-husky-950 text-[11px] text-husky-300 text-center">
        <p className="font-semibold text-husky-100">Decul Assembly © 2026</p>
        <p className="text-[10px] text-husky-300/80">Teknik Industri - Telkom University</p>
      </div>
    </aside>
  );
};

export default Sidebar;
