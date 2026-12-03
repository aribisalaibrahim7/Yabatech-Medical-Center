import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, X, Pill } from 'lucide-react';

export default function DischargeModal({ isOpen, onClose, admission, onSuccess }) {
  const [finalDiagnosis, setFinalDiagnosis] = useState('');
  const [treatmentSummary, setTreatmentSummary] = useState('');
  const [dischargeCondition, setDischargeCondition] = useState('RECOVERED');
  const [meds, setMeds] = useState(['']);
  const [billingStatus, setBillingStatus] = useState('PENDING');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !admission) return null;

  const handleAddMed = () => setMeds([...meds, '']);
  const handleMedChange = (index, value) => {
    const updated = [...meds];
    updated[index] = value;
    setMeds(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admissions/discharge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({
          admissionId: admission._id,
          finalDiagnosis,
          treatmentSummary,
          dischargeCondition,
          prescribedMedications: meds.filter((m) => m.trim().length > 0),
          billingStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Discharge failed');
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
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
              ✓
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Atomic Patient Discharge Protocol</h3>
              <p className="text-xs text-slate-500">
                Releases Bed {admission.bed?.bedNumber} and records discharge summary
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          {/* Admission Summary Card */}
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-500">Patient:</span>{' '}
              <span className="font-bold text-slate-800">{admission.patient?.fullName}</span>
            </div>
            <div>
              <span className="text-slate-500">Bed:</span>{' '}
              <span className="font-bold text-slate-800">
                {admission.bed?.ward} - {admission.bed?.bedNumber}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Admit Date:</span>{' '}
              <span className="font-medium text-slate-700">
                {new Date(admission.admissionDate).toLocaleDateString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Admission No:</span>{' '}
              <span className="font-mono text-slate-700 font-semibold">{admission.admissionNumber}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Discharge Condition</label>
              <select
                value={dischargeCondition}
                onChange={(e) => setDischargeCondition(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              >
                <option value="RECOVERED">Recovered / Clinically Well</option>
                <option value="IMPROVED">Improved / Outpatient Care</option>
                <option value="TRANSFERRED">Transferred to External Facility</option>
                <option value="AGAINST_MEDICAL_ADVICE">Against Medical Advice (AMA)</option>
                <option value="DECEASED">Deceased</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Billing Settlement</label>
              <select
                value={billingStatus}
                onChange={(e) => setBillingStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              >
                <option value="PENDING">Pending Insurance / Clearance</option>
                <option value="CLEARED">Cleared & Settled</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Final Confirmed Diagnosis *</label>
            <input
              type="text"
              required
              placeholder="e.g. Acute Cholecystitis - Resolved Post-Op"
              value={finalDiagnosis}
              onChange={(e) => setFinalDiagnosis(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment & Clinical Summary *</label>
            <textarea
              required
              rows={3}
              placeholder="Summary of inpatient stay, therapeutic interventions, and follow-up plan..."
              value={treatmentSummary}
              onChange={(e) => setTreatmentSummary(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Prescribed Discharge Medications</label>
              <button
                type="button"
                onClick={handleAddMed}
                className="text-xs text-blue-600 font-bold hover:underline"
              >
                + Add Medication
              </button>
            </div>
            <div className="space-y-2">
              {meds.map((m, idx) => (
                <input
                  key={idx}
                  type="text"
                  placeholder="e.g. Amoxicillin 500mg TDS x 5 days"
                  value={m}
                  onChange={(e) => handleMedChange(idx, e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
                />
              ))}
            </div>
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
              className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 shadow-sm disabled:opacity-50"
            >
              {loading ? 'Releasing Bed & Processing...' : 'Authorize Discharge'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
