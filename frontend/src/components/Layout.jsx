import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';

const Layout = () => {
  return (
    <div className="flex h-screen bg-husky-50 overflow-hidden font-sans">
      {/* Sidebar Kiri */}
      <Sidebar />

      {/* Konten Kanan */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header Atas */}
        <Header />

        {/* Dynamic Route Pages */}
        <main className="flex-1 overflow-y-auto p-6 bg-husky-50">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
