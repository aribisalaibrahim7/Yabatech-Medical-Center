import React, { useState, useEffect } from 'react';
import DigitalIdCard from '../components/DigitalIdCard';
import MedicalTimeline from '../components/MedicalTimeline';
import NewRecordModal from '../components/NewRecordModal';
import AdmissionModal from '../components/AdmissionModal';
import DischargeModal from '../components/DischargeModal';
import { ArrowLeft, User, Phone, MapPin, HeartPulse, ShieldAlert, Plus, BedDouble } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PatientDetail({ patient, onBack }) {
  const { hasRole } = useAuth();
  const [patientData, setPatientData] = useState(patient);
  const [activeAdmission, setActiveAdmission] = useState(null);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);
  const [isDischargeModalOpen, setIsDischargeModalOpen] = useState(false);

  const fetchPatientDetails = async () => {
    try {
      const res = await fetch(`/api/patients/${patient._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setPatientData(data.data.patient);
        setActiveAdmission(data.data.activeAdmission);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRecords = async () => {
    try {
      const res = await fetch(`/api/patients/${patient._id}/medical-records`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success) {
        setMedicalRecords(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPatientDetails();
    fetchRecords();
  }, [patient._id]);

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patient Directory</span>
        </button>

        <div className="flex items-center gap-2">
          {activeAdmission ? (
            hasRole('ADMIN', 'DOCTOR') && (
              <button
                onClick={() => setIsDischargeModalOpen(true)}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-sm"
              >
                Discharge Inpatient
              </button>
            )
          ) : (
            hasRole('ADMIN', 'DOCTOR', 'RECEPTIONIST') && (
              <button
                onClick={() => setIsAdmitModalOpen(true)}
                className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-500 shadow-sm"
              >
                Admit Patient to Bed
              </button>
            )
          )}
          {hasRole('ADMIN', 'DOCTOR', 'NURSE') && (
            <button
              onClick={() => setIsRecordModalOpen(true)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm"
            >
              + New Clinical Encounter
            </button>
          )}
        </div>
      </div>

      {/* Active Admission Banner if Admitted */}
      {activeAdmission && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold">
              <BedDouble className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700">Currently Inpatient</span>
                <span className="font-mono text-xs font-bold text-slate-800">{activeAdmission.admissionNumber}</span>
              </div>
              <p className="text-xs text-slate-700 mt-0.5">
                Ward: <strong>{activeAdmission.bed?.ward}</strong> • Bed: <strong>{activeAdmission.bed?.bedNumber}</strong> (Room {activeAdmission.bed?.roomNumber})
              </p>
            </div>
          </div>
          {hasRole('ADMIN', 'DOCTOR') && (
            <button
              onClick={() => setIsDischargeModalOpen(true)}
              className="rounded-lg bg-white border border-rose-300 text-rose-700 px-3 py-1.5 text-xs font-bold hover:bg-rose-50"
            >
              Discharge Patient
            </button>
          )}
        </div>
      )}

      {/* 2-Column Clinical Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Digital ID Badge & Demographics */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <DigitalIdCard
              patient={patientData}
              onCardReplaced={(updated) => setPatientData(updated)}
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Contact & Demographics</h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 block">Phone:</span>
                <span className="font-bold text-slate-800 font-mono">{patientData.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Email:</span>
                <span className="text-slate-800">{patientData.email || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Residential Address:</span>
                <span className="text-slate-800">{patientData.address || 'Not provided'}</span>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block">Emergency Contact:</span>
                <span className="font-semibold text-slate-800">
                  {patientData.emergencyContact?.name} ({patientData.emergencyContact?.relationship})
                </span>
                <p className="font-mono text-slate-600">{patientData.emergencyContact?.phone}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Clinical Alerts</h3>
            <div>
              <span className="text-slate-400 text-xs block">Allergies:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {patientData.allergies?.length > 0 ? (
                  patientData.allergies.map((a, i) => (
                    <span key={i} className="rounded bg-rose-100 text-rose-800 px-2 py-0.5 text-xs font-bold">
                      {a}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">None reported</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-slate-400 text-xs block">Existing Conditions:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {patientData.existingConditions?.length > 0 ? (
                  patientData.existingConditions.map((c, i) => (
                    <span key={i} className="rounded bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-medium">
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">None reported</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Medical Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <MedicalTimeline
            records={medicalRecords}
            onAddRecord={() => setIsRecordModalOpen(true)}
          />
        </div>
      </div>

      {/* Modals */}
      <NewRecordModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        patientId={patientData._id}
        onSuccess={() => fetchRecords()}
      />

      <AdmissionModal
        isOpen={isAdmitModalOpen}
        onClose={() => setIsAdmitModalOpen(false)}
        initialBed={null}
        onSuccess={() => fetchPatientDetails()}
      />

      <DischargeModal
        isOpen={isDischargeModalOpen}
        onClose={() => setIsDischargeModalOpen(false)}
        admission={activeAdmission}
        onSuccess={() => {
          fetchPatientDetails();
          fetchRecords();
        }}
      />
    </div>
  );
}
