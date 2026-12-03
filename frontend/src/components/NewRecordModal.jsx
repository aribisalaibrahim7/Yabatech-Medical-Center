import React, { useState } from 'react';
import { Stethoscope, X } from 'lucide-react';

export default function NewRecordModal({ isOpen, onClose, patientId, onSuccess }) {
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [temp, setTemp] = useState('');
  const [bp, setBp] = useState('');
  const [pulse, setPulse] = useState('');
  const [resp, setResp] = useState('');
  const [spo2, setSpo2] = useState('');
  const [rxName, setRxName] = useState('');
  const [rxDosage, setRxDosage] = useState('');
  const [rxFreq, setRxFreq] = useState('');
  const [rxDuration, setRxDuration] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const prescriptions = rxName.trim()
        ? [{ medicineName: rxName, dosage: rxDosage, frequency: rxFreq, duration: rxDuration }]
        : [];

      const vitalSigns = {};
      if (temp) vitalSigns.temperature = Number(temp);
      if (bp.trim()) vitalSigns.bloodPressure = bp.trim();
      if (pulse) vitalSigns.pulseRate = Number(pulse);
      if (resp) vitalSigns.respiratoryRate = Number(resp);
      if (spo2) vitalSigns.oxygenSaturation = Number(spo2);

      const res = await fetch('/api/medical-records', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({
          patientId,
          reasonForVisit,
          diagnosis,
          treatmentPlan,
          symptoms: symptoms.split(',').map((s) => s.trim()).filter(Boolean),
          vitalSigns,
          prescriptions,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save record');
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
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Log Clinical Encounter</h3>
              <p className="text-xs text-slate-500">Record vital signs, assessment, diagnosis and medications</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Chief Complaint / Reason *</label>
            <input
              type="text"
              required
              placeholder="e.g. Routine follow-up, Acute migraine, Fever x 3 days"
              value={reasonForVisit}
              onChange={(e) => setReasonForVisit(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Vitals Ribbon */}
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Vital Signs</span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500">Temp (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="36.8"
                  value={temp}
                  onChange={(e) => setTemp(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">BP (mmHg)</label>
                <input
                  type="text"
                  placeholder="120/80"
                  value={bp}
                  onChange={(e) => setBp(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Pulse (bpm)</label>
                <input
                  type="number"
                  placeholder="72"
                  value={pulse}
                  onChange={(e) => setPulse(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Resp (/min)</label>
                <input
                  type="number"
                  placeholder="16"
                  value={resp}
                  onChange={(e) => setResp(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">SpO2 (%)</label>
                <input
                  type="number"
                  placeholder="98"
                  value={spo2}
                  onChange={(e) => setSpo2(e.target.value)}
                  className="w-full rounded border border-slate-300 p-1.5 text-xs bg-white font-bold text-emerald-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Diagnosis *</label>
            <input
              type="text"
              required
              placeholder="e.g. Essential Hypertension, Bronchitis"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Symptoms (comma separated)</label>
            <input
              type="text"
              placeholder="Headache, Fatigue, Cough"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment Plan</label>
            <textarea
              rows={2}
              placeholder="Recommended care, diet, rest, diagnostic tests..."
              value={treatmentPlan}
              onChange={(e) => setTreatmentPlan(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Prescription Item</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                type="text"
                placeholder="Medicine Name"
                value={rxName}
                onChange={(e) => setRxName(e.target.value)}
                className="rounded border border-slate-300 p-1.5 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Dosage (500mg)"
                value={rxDosage}
                onChange={(e) => setRxDosage(e.target.value)}
                className="rounded border border-slate-300 p-1.5 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Frequency (TDS)"
                value={rxFreq}
                onChange={(e) => setRxFreq(e.target.value)}
                className="rounded border border-slate-300 p-1.5 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Duration (7 days)"
                value={rxDuration}
                onChange={(e) => setRxDuration(e.target.value)}
                className="rounded border border-slate-300 p-1.5 text-xs bg-white"
              />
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
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 shadow-sm disabled:opacity-50"
            >
              {loading ? 'Saving Encounter...' : 'Save Encounter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
