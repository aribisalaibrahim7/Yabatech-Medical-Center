import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginView from './pages/LoginView';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import PatientsList from './pages/PatientsList';
import PatientDetail from './pages/PatientDetail';
import BedsView from './pages/BedsView';
import AdmissionsView from './pages/AdmissionsView';
import PharmacyView from './pages/PharmacyView';
import BillingView from './pages/BillingView';
import LabView from './pages/LabView';
import AuditLogsView from './pages/AuditLogsView';
import QRScannerModal from './components/QRScannerModal';
import NewPatientModal from './components/NewPatientModal';

function MainLayout() {
  const { isAuthenticated, validating } = useAuth();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isNewPatientModalOpen, setIsNewPatientModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // While the startup token validation is in-flight, show a neutral loading screen.
  // This prevents any authenticated API calls from firing with a stale/invalid token.
  if (validating) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-blue-600 shadow-xl mb-2">
            <span className="text-xl">🏥</span>
          </div>
          <p className="text-slate-400 text-xs animate-pulse font-medium tracking-wide">Verifying session…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  const handlePatientSelect = (pat) => {
    setSelectedPatient(pat);
  };

  const handleBackToPatients = () => {
    setSelectedPatient(null);
  };

  const handleTabChange = (tab) => {
    setSelectedPatient(null);
    setCurrentTab(tab);
    setIsSidebarOpen(false);
  };

  const renderContent = () => {
    if (selectedPatient) {
      return (
        <PatientDetail
          patient={selectedPatient}
          onBack={handleBackToPatients}
        />
      );
    }

    switch (currentTab) {
      case 'dashboard':
        return (
          <Dashboard
            onNavigateTab={setCurrentTab}
            onOpenQrScanner={() => setIsQrModalOpen(true)}
            onOpenNewPatient={() => setIsNewPatientModalOpen(true)}
          />
        );
      case 'patients':
        return (
          <PatientsList
            onSelectPatient={handlePatientSelect}
            onOpenNewPatient={() => setIsNewPatientModalOpen(true)}
          />
        );
      case 'beds':
        return <BedsView />;
      case 'admissions':
        return <AdmissionsView />;
      case 'pharmacy':
        return <PharmacyView />;
      case 'lab':
        return <LabView />;
      case 'billing':
        return <BillingView />;
      case 'audit':
        return <AuditLogsView />;
      default:
        return <Dashboard onNavigateTab={setCurrentTab} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <div
        className={`fixed inset-0 z-30 bg-slate-950/50 transition-opacity duration-200 lg:hidden ${
          isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsSidebarOpen(false)}
      />

      <Sidebar
        currentTab={currentTab}
        setCurrentTab={handleTabChange}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onOpenNewPatient={() => {
          setIsSidebarOpen(false);
          setIsNewPatientModalOpen(true);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar
          onOpenQrScanner={() => setIsQrModalOpen(true)}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-8">
          <div className="mx-auto w-full max-w-7xl">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Modals */}
      <QRScannerModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
      />

      <NewPatientModal
        isOpen={isNewPatientModalOpen}
        onClose={() => setIsNewPatientModalOpen(false)}
        onSuccess={(newPat) => {
          setSelectedPatient(newPat);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
