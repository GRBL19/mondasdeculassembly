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
import AdminDashboard from './pages/AdminDashboard';
import AdminAuditPage from './pages/AdminAuditPage';
import QaDashboard from './pages/QaDashboard';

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
            {/* 1. Modul Operator */}
            <Route
              path="/operator"
              element={
                <ProtectedRoute allowedRoles={['Operator', 'Admin Sistem', 'Admin']}>
                  <OperatorPage />
                </ProtectedRoute>
              }
            />
            {/* Backward compatibility aliases for Operator */}
            <Route path="/operator/downtime" element={<Navigate to="/operator?tab=report" replace />} />
            <Route path="/operator/checklist" element={<Navigate to="/operator?tab=am" replace />} />
            <Route path="/operator/sop" element={<Navigate to="/operator?tab=report" replace />} />

            {/* 2. Modul Teknisi */}
            <Route
              path="/teknisi"
              element={
                <ProtectedRoute allowedRoles={['Teknisi', 'Admin Sistem', 'Admin']}>
                  <TeknisiPage />
                </ProtectedRoute>
              }
            />
            {/* Backward compatibility aliases for Teknisi */}
            <Route path="/teknisi/tiket" element={<Navigate to="/teknisi?tab=reports" replace />} />
            <Route path="/teknisi/pm" element={<Navigate to="/teknisi?tab=pm" replace />} />

            {/* 3. Modul Production Supervisor */}
            <Route
              path="/spv"
              element={
                <ProtectedRoute allowedRoles={['Production Supervisor', 'SPV Produksi', 'Admin Sistem', 'Admin']}>
                  <DashboardSPV />
                </ProtectedRoute>
              }
            />
            {/* Backward compatibility aliases for SPV */}
            <Route path="/spv/dashboard" element={<Navigate to="/spv?tab=overview" replace />} />
            <Route path="/spv/validasi" element={<Navigate to="/spv?tab=cause" replace />} />
            <Route path="/spv/maintenance" element={<Navigate to="/spv?tab=monitoring" replace />} />

            {/* 4. Modul QC Inspector */}
            <Route
              path="/qa"
              element={
                <ProtectedRoute allowedRoles={['QC Inspector', 'QA', 'Admin Sistem', 'Admin']}>
                  <QaDashboard />
                </ProtectedRoute>
              }
            />

            {/* 5. Modul Admin Sistem */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['Admin Sistem', 'Admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit"
              element={
                <ProtectedRoute allowedRoles={['Admin Sistem', 'Admin']}>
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
