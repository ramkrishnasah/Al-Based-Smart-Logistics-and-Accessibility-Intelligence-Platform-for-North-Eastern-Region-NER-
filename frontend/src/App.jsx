import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import HomePage from './pages/HomePage';
import OverviewPage from './pages/OverviewPage';
import LogisticsDashboardPage from './pages/LogisticsDashboardPage';
import MapRoutingPage from './pages/MapRoutingPage';
import ShipmentsFleetPage from './pages/ShipmentsFleetPage';
import RiskAiPage from './pages/RiskAiPage';
import AccessibilityPage from './pages/AccessibilityPage';
import WarehousePage from './pages/WarehousePage';
import DriverPage from './pages/DriverPage';
import CitizenPage from './pages/CitizenPage';
import { EmergenciesPage } from './pages/EmergencyReportsPage';
import ReportsCenterPage from './pages/ReportsCenterPage';
import AdminPage from './pages/AdminPage';
import RoleProtectedRoute from './components/RoleProtectedRoute';
import AuthSuccessPopup from './components/AuthSuccessPopup';
import RbacHierarchyPage from './pages/RbacHierarchyPage';
import GovPortalsPage from './pages/GovPortalsPage';
import ArchitectureBlueprintPage from './pages/ArchitectureBlueprintPage';
import DeploymentPage from './pages/DeploymentPage';
import RoadmapPage from './pages/RoadmapPage';
import InteractiveLabPage from './pages/InteractiveLabPage';
import { ProfilePage, SettingsPage } from './pages/ProfileSettingsPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import CareerPage from './pages/CareerPage';

function MainApp() {
  const { loading } = useAuth();
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0b1220', color: '#cbd5e1' }}>
        Initializing NER SmartLogistics…
      </div>
    );
  }

  return (
    <Layout>
      <Routes>
        {/* Canonical Section 11.1 Routes — Role-Protected Login Panels */}
        <Route
          path="/super-admin/dashboard"
          element={
            <RoleProtectedRoute
              title="Super Admin Login"
              subtitle="Full MongoDB Atlas & platform governance"
              badgeLabel="Super Admin"
              allowedRoles={['admin']}
              accentColor="#0f766e"
              suggestedEmail="admin@ner.gov.in"
            >
              <AdminPage />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/central/dashboard"
          element={
            <RoleProtectedRoute
              title="Central Admin Login"
              subtitle="8-state corridor comparison & national planning"
              badgeLabel="Central Admin"
              allowedRoles={['admin', 'gov_authority']}
              accentColor="#1d4ed8"
              suggestedEmail="gov@ner.gov.in"
            >
              <GovPortalsPage initialRoleTab="central" />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/state/dashboard"
          element={
            <RoleProtectedRoute
              title="State Admin Login"
              subtitle="State-level advisories, districts & road connectivity"
              badgeLabel="State Admin"
              allowedRoles={['admin', 'gov_authority']}
              accentColor="#047857"
              suggestedEmail="gov@ner.gov.in"
            >
              <GovPortalsPage initialRoleTab="state" />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/district/dashboard"
          element={
            <RoleProtectedRoute
              title="District Admin Login"
              subtitle="Local road status verification & emergency coordination"
              badgeLabel="District Admin"
              allowedRoles={['admin', 'gov_authority', 'emergency_team']}
              accentColor="#4f46e5"
              suggestedEmail="gov@ner.gov.in"
            >
              <GovPortalsPage initialRoleTab="district" />
            </RoleProtectedRoute>
          }
        />
        <Route path="/logistics/dashboard" element={<LogisticsDashboardPage />} />
        <Route path="/logistics/shipments" element={<ShipmentsFleetPage initialTab="shipments" />} />
        <Route path="/logistics/fleet" element={<ShipmentsFleetPage initialTab="fleet" />} />
        <Route path="/routes" element={<MapRoutingPage />} />
        <Route path="/warehouse/dashboard" element={<WarehousePage />} />
        <Route path="/emergency/dashboard" element={<EmergenciesPage />} />
        <Route path="/analytics/dashboard" element={<ArchitectureBlueprintPage />} />
        <Route path="/driver/dashboard" element={<DriverPage />} />
        <Route path="/citizen/dashboard" element={<CitizenPage />} />
        <Route path="/accessibility/dashboard" element={<AccessibilityPage />} />
        <Route path="/map" element={<MapRoutingPage />} />
        <Route path="/accessibility" element={<AccessibilityPage />} />
        <Route path="/reports" element={<ReportsCenterPage />} />
        <Route path="/public" element={<CitizenPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* Friendly Aliases (keep all previous links working!) */}
        <Route path="/dashboard" element={<OverviewPage />} />
        <Route path="/shipments" element={<ShipmentsFleetPage initialTab="shipments" />} />
        <Route path="/risk-ai" element={<RiskAiPage />} />
        <Route path="/warehouse" element={<WarehousePage />} />
        <Route path="/driver" element={<DriverPage />} />
        <Route path="/citizen" element={<CitizenPage />} />
        <Route path="/emergencies" element={<EmergenciesPage />} />
        <Route
          path="/admin"
          element={
            <RoleProtectedRoute
              title="Super Admin Login"
              subtitle="Full MongoDB Atlas & platform governance"
              badgeLabel="Super Admin"
              allowedRoles={['admin']}
              accentColor="#0f766e"
              suggestedEmail="admin@ner.gov.in"
            >
              <AdminPage />
            </RoleProtectedRoute>
          }
        />
        <Route path="/rbac" element={<RbacHierarchyPage />} />
        <Route
          path="/gov"
          element={
            <RoleProtectedRoute
              title="Central Admin Login"
              subtitle="8-state corridor comparison & national planning"
              badgeLabel="Central Admin"
              allowedRoles={['admin', 'gov_authority']}
              accentColor="#1d4ed8"
              suggestedEmail="gov@ner.gov.in"
            >
              <GovPortalsPage initialRoleTab="central" />
            </RoleProtectedRoute>
          }
        />
        <Route path="/architecture" element={<ArchitectureBlueprintPage />} />
        <Route path="/deployment" element={<DeploymentPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/interactive" element={<InteractiveLabPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/career" element={<CareerPage />} />
          <Route path="/careers" element={<Navigate to="/career" replace />} />
          <Route path="/login" element={<LoginPage initialMode="login" />} />
          <Route path="/register" element={<LoginPage initialMode="register" />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/*" element={<MainApp />} />
        </Routes>
        <AuthSuccessPopup />
      </AuthProvider>
    </BrowserRouter>
  );
}
