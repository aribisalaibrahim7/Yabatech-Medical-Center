import React, { useState } from 'react';
import InteractiveBedGrid from '../components/InteractiveBedGrid';
import AdmissionModal from '../components/AdmissionModal';
import DischargeModal from '../components/DischargeModal';
import { useAuth } from '../context/AuthContext';

export default function BedsView() {
  const { hasRole } = useAuth();
  const [selectedAvailableBed, setSelectedAvailableBed] = useState(null);
  const [selectedOccupiedBed, setSelectedOccupiedBed] = useState(null);
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);
  const [isDischargeModalOpen, setIsDischargeModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSelectAvailableBed = (bed) => {
    if (!hasRole('ADMIN', 'DOCTOR', 'RECEPTIONIST')) {
      alert('Admission authorization required: Only Admins, Doctors, and Receptionists can admit patients.');
      return;
    }
    setSelectedAvailableBed(bed);
    setIsAdmitModalOpen(true);
  };

  const handleSelectOccupiedBed = (bed) => {
    if (!hasRole('ADMIN', 'DOCTOR')) {
      alert('Clinical discharge authorization required: Only attending physicians or administrators can authorize inpatient discharge.');
      return;
    }
    setSelectedOccupiedBed(bed);
    setIsDischargeModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <InteractiveBedGrid
        refreshKey={refreshKey}
        onSelectAvailableBed={handleSelectAvailableBed}
        onSelectOccupiedBed={handleSelectOccupiedBed}
      />

      {/* Admission Modal prefilling selected available bed */}
      <AdmissionModal
        isOpen={isAdmitModalOpen}
        onClose={() => setIsAdmitModalOpen(false)}
        initialBed={selectedAvailableBed}
        onSuccess={() => {
          setIsAdmitModalOpen(false);
          setRefreshKey((k) => k + 1);
        }}
      />

      {/* Discharge Modal prefilling selected occupied bed's admission */}
      <DischargeModal
        isOpen={isDischargeModalOpen}
        onClose={() => setIsDischargeModalOpen(false)}
        admission={selectedOccupiedBed?.currentAdmission}
        onSuccess={() => {
          setIsDischargeModalOpen(false);
          setRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}
