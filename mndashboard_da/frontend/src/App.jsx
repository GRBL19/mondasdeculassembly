import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, ROLE_HOME_MAP } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';
import OperatorPage from './pages/OperatorPage';
import TeknisiPage from './pages/TeknisiPage';
import DashboardSPV from './pages/DashboardSPV';
import QaDashboard from './pages/QaDashboard';
import AdminDashboard from './pages/AdminDashboard';

// Root Index Redirector: Otomatis arahkan user yang sudah login ke dashboard perannya
const RootRedirector = () => {
  const { user, token, loading } = useAuth();

  if (loading) return null;

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const targetPath = ROLE_HOME_MAP[user.role] || '/login';
  return <Navigate to={targetPath} replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Root Redirector */}
          <Route path="/" element={<RootRedirector />} />

          {/* Protected Routes didalam Main Layout */}
          <Route element={<Layout />}>
            {/* 1. Modul Operator: Input Downtime & Checklist AM */}
            <Route
              path="/operator"
              element={
                <ProtectedRoute allowedRoles={['Operator', 'Admin Sistem']}>
                  <OperatorPage />
                </ProtectedRoute>
              }
            />

            {/* 2. Modul Teknisi: Penanganan Gangguan & Realisasi PM */}
            <Route
              path="/teknisi"
              element={
                <ProtectedRoute allowedRoles={['Teknisi', 'Admin Sistem']}>
                  <TeknisiPage />
                </ProtectedRoute>
              }
            />

            {/* 3. Modul SPV Produksi: Executive Dashboard & Validasi Data */}
            <Route
              path="/spv"
              element={
                <ProtectedRoute allowedRoles={['SPV Produksi', 'Admin Sistem']}>
                  <DashboardSPV />
                </ProtectedRoute>
              }
            />

            {/* 4. Modul QA: Laporan & Ekspor Data */}
            <Route
              path="/qa"
              element={
                <ProtectedRoute allowedRoles={['QA', 'Admin Sistem']}>
                  <QaDashboard />
                </ProtectedRoute>
              }
            />

            {/* 5. Modul Admin Sistem: Kelola User, Master Data & Impor */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['Admin Sistem']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

