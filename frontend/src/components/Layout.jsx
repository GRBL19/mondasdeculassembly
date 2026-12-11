import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';

const Layout = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();

  // Tutup drawer otomatis saat rute/tab berubah di mobile
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname, location.search]);

  return (
    <div className="flex min-h-screen lg:h-screen bg-[#fdfdff] overflow-x-hidden lg:overflow-hidden font-sans text-slate-900">
      {/* Backdrop overlay mobile saat drawer terbuka */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Kiri (Desktop static, Mobile drawer) */}
      <Sidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Konten Kanan */}
      <div className="flex-1 flex flex-col min-w-0 w-full lg:overflow-hidden bg-[#fdfdff]">
        {/* Header Atas */}
        <Header onMenuClick={() => setMobileSidebarOpen(true)} />

        {/* Dynamic Route Pages */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 bg-[#fdfdff]">
          <div className="max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
