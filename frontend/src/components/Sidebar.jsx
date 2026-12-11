import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoMonitoring from '../assets/logo-monitoring.png';
import {
  AlertOctagon,
  History,
  Wrench,
  BarChart3,
  PieChart,
  Layers,
  Clock,
  CheckCircle2,
  ListFilter,
  FileSpreadsheet,
  Users,
  Database,
  ShieldCheck,
  ClipboardCheck,
  CalendarDays,
  X
} from 'lucide-react';

const Sidebar = ({ isOpen = false, onClose }) => {
  const { user } = useAuth();
  const location = useLocation();
  const currentRole = user?.role;

  // Normalisasi role jika masih SPV Produksi atau QA
  const effectiveRole =
    currentRole === 'SPV Produksi' ? 'Production Supervisor' :
    currentRole === 'QA' ? 'QC Inspector' :
    currentRole;

  // Navigasi menu disesuaikan dengan aturan peran
  const menuConfig = {
    'Operator': {
      items: [
        { label: 'Lapor Downtime', path: '/operator?tab=report', icon: AlertOctagon, tab: 'report', highlight: true },
        { label: 'Riwayat Laporan', path: '/operator?tab=history', icon: History, tab: 'history' },
        { label: 'Status Maintenance', path: '/operator?tab=maintenance', icon: Wrench, tab: 'maintenance' },
        { label: 'Autonomous Maintenance', path: '/operator?tab=am', icon: ClipboardCheck, tab: 'am' },
      ]
    },
    'Production Supervisor': {
      items: [
        { label: 'Production Overview', path: '/spv', icon: BarChart3, tab: 'overview' },
        { label: 'Analisis Penyebab', path: '/spv?tab=cause', icon: PieChart, tab: 'cause' },
        { label: 'Analisis Varian', path: '/spv?tab=variant', icon: Layers, tab: 'variant' },
        { label: 'Performa Shift', path: '/spv?tab=shift', icon: Clock, tab: 'shift' },
        { label: 'Follow-Up Monitoring', path: '/spv?tab=monitoring', icon: CheckCircle2, tab: 'monitoring' },
      ]
    },
    'Teknisi': {
      items: [
        { label: 'Laporan Masuk', path: '/teknisi?tab=reports', icon: ListFilter, tab: 'reports', highlight: true },
        { label: 'Diagnosis & Perbaikan', path: '/teknisi?tab=repair', icon: Wrench, tab: 'repair' },
        { label: 'Riwayat Pekerjaan', path: '/teknisi?tab=history', icon: History, tab: 'history' },
        { label: 'Preventive Maintenance', path: '/teknisi?tab=pm', icon: CalendarDays, tab: 'pm' },
      ]
    },
    'QC Inspector': {
      items: [
        { label: 'Quality Overview', path: '/qa?tab=overview', icon: BarChart3, tab: 'overview' },
        { label: 'Defect Analysis', path: '/qa?tab=defect', icon: PieChart, tab: 'defect' },
        { label: 'Monitoring Varian Preform', path: '/qa?tab=variants', icon: Layers, tab: 'variants' },
        { label: 'Inspeksi Pasca-Downtime', path: '/qa?tab=form', icon: ClipboardCheck, tab: 'form', highlight: true },
        { label: 'Riwayat & Status Mutu', path: '/qa?tab=history', icon: History, tab: 'history' },
      ]
    },
    'Admin Sistem': {
      items: [
        { label: 'Manajemen Pengguna (RBAC)', path: '/admin?tab=users', icon: Users, tab: 'users' },
        { label: 'Master Data Husky 7', path: '/admin?tab=master', icon: Database, tab: 'master' },
        { label: 'Master Maintenance', path: '/admin?tab=maintenance', icon: ClipboardCheck, tab: 'maintenance' },
        { label: 'Data Downtime & Audit', path: '/admin?tab=downtime', icon: FileSpreadsheet, tab: 'downtime' },
        { label: 'Audit Trail & Keamanan', path: '/admin/audit', icon: ShieldCheck, tab: 'audit' },
      ]
    }
  };

  const currentRoleConfig = menuConfig[effectiveRole] || menuConfig['Operator'];

  // Cek apakah item aktif berdasarkan pathname dan search query
  const isItemActive = (item) => {
    const searchParams = new URLSearchParams(location.search);
    const defaultTabs = { '/operator': 'report', '/teknisi': 'reports', '/admin': 'users' };
    const activeTab = searchParams.get('tab') || defaultTabs[location.pathname] || 'overview';

    if (item.path.includes('?tab=')) {
      return location.pathname === item.path.split('?')[0] && activeTab === item.tab;
    }
    if (item.path === '/admin/audit') {
      return location.pathname === '/admin/audit';
    }
    return location.pathname === item.path && activeTab === 'overview';
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-72 sm:w-64 bg-[#141416] text-[#fdfdff] flex flex-col shrink-0 border-r border-[#202024] select-none font-sans transform transition-transform duration-200 ease-out lg:static lg:w-64 lg:translate-x-0 ${
        isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
      aria-label="Navigasi Utama"
    >
      {/* Brand Header */}
      <div className="p-4 sm:p-5 border-b border-[#202024] flex items-center justify-between gap-2 bg-[#141416]">
        <div className="flex items-center space-x-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#fdfdff] flex items-center justify-center shadow-md p-1.5 border border-white/20 shrink-0">
            <img src={logoMonitoring} alt="Logo Husky 7 Monitor" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-[#fdfdff] text-sm tracking-tight leading-tight truncate">
              HUSKY 7 MONITOR
            </h1>
            <p className="text-[11px] text-neutral-400 uppercase tracking-wider font-semibold truncate">PT Uniplastindo Interbuana</p>
          </div>
        </div>

        {/* Tombol Tutup Drawer Mobile */}
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-[#fdfdff] hover:bg-[#202026] transition shrink-0"
          aria-label="Tutup menu navigasi"
        >
          <X size={20} />
        </button>
      </div>

      {/* Role Navigation */}
      <div className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto">
        <div className="space-y-1.5">
          {currentRoleConfig.items.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);
            return (
              <NavLink
                key={item.label}
                to={item.path}
                onClick={() => onClose?.()}
                className={`flex items-center space-x-3 px-3.5 py-3 lg:py-2.5 min-h-[44px] rounded-xl text-sm lg:text-xs font-semibold transition ${
                  active
                    ? 'bg-[#e71b40] text-[#fdfdff] shadow-md'
                    : 'text-[#fdfdff] hover:bg-[#202026]'
                } ${item.highlight && !active ? 'border border-[#e71b40] text-[#fdfdff]' : ''}`}
              >
                <Icon size={18} className={active ? 'text-[#fdfdff]' : item.highlight ? 'text-[#e71b40]' : 'text-neutral-400'} />
                <span className="leading-tight flex-1">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
