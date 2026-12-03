import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, AlertTriangle, CheckCircle, X } from 'lucide-react';

export default function AdmissionModal({ isOpen, onClose, initialBed, onSuccess }) {
  const { currentUser } = useAuth();
  const [patients, setPatients] = useState([]);
  const [beds, setBeds] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedBedId, setSelectedBedId] = useState(initialBed?._id || '');
  const [reason, setReason] = useState('');
  const [initialDiagnosis, setInitialDiagnosis] = useState('');
  const [admissionType, setAdmissionType] = useState('ROUTINE');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialBed) {
      setSelectedBedId(initialBed._id);
    }
  }, [initialBed]);

  useEffect(() => {
    if (!isOpen) return;

    // Fetch outpatients available for admission
    fetch('/api/patients?limit=100', {
      headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          const eligible = data.data.patients.filter((p) => p.currentStatus !== 'ADMITTED');
          setPatients(eligible);
          if (eligible.length > 0 && !selectedPatientId) {
            setSelectedPatientId(eligible[0]._id);
          }
        }
      });

    // Fetch available beds
    fetch('/api/beds/grid', {
      headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          const avail = data.data.beds.filter((b) => b.status === 'AVAILABLE');
          setBeds(avail);
        }
      });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admissions/admit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({
          patientId: selectedPatientId,
          bedId: selectedBedId,
          reasonForAdmission: reason,
          initialDiagnosis,
          admissionType,
          attendingDoctorId: currentUser?._id,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Admission failed');
      }

      if (onSuccess) onSuccess(data.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
              🏥
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Inpatient Admission Workflow</h3>
              <p className="text-xs text-slate-500">Atomic Bed Allocation with Zero Double-Booking Mutex</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Admission Collision / Error</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          {/* Mutex Notice */}
          <div className="rounded-lg bg-blue-50/60 border border-blue-200 p-3 text-xs text-blue-800 flex items-center gap-2">
            <Lock className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <span>Database Mutex locks selected bed atomically to prevent simultaneous double-booking.</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Patient Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              >
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.fullName} ({p.patientId}) - {p.bloodGroup}
                  </option>
                ))}
              </select>
            </div>

            {/* Bed Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Available Bed</label>
              <select
                value={selectedBedId}
                onChange={(e) => setSelectedBedId(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              >
                {initialBed && <option value={initialBed._id}>{initialBed.ward} - Bed {initialBed.bedNumber}</option>}
                {beds.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.ward} - Bed {b.bedNumber} (Room {b.roomNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Type</label>
              <select
                value={admissionType}
                onChange={(e) => setAdmissionType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              >
                <option value="ROUTINE">Routine Inpatient</option>
                <option value="EMERGENCY">Emergency Admission</option>
                <option value="REFERRAL">Hospital Referral</option>
                <option value="SURGERY">Surgical Admission</option>
                <option value="OBSERVATION">Clinical Observation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Attending Physician</label>
              <input
                type="text"
                disabled
                value={currentUser?.fullName || 'Attending Doctor'}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 p-2 text-xs text-slate-600 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Working Diagnosis *</label>
            <input
              type="text"
              required
              placeholder="e.g. Acute Appendicitis, Hypertensive Emergency"
              value={initialDiagnosis}
              onChange={(e) => setInitialDiagnosis(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Reason for Admission *</label>
            <textarea
              required
              rows={3}
              placeholder="Describe symptoms, vital instability, and plan for inpatient care..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? 'Committing Transaction...' : 'Confirm Admission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
