import React, { useState, useEffect } from 'react';
import DischargeModal from '../components/DischargeModal';
import AdmissionModal from '../components/AdmissionModal';
import { BedDouble, CheckCircle, Clock, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdmissionsView() {
  const { hasRole } = useAuth();
  const [activeAdmissions, setActiveAdmissions] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('ACTIVE');
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [isDischargeModalOpen, setIsDischargeModalOpen] = useState(false);
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);

  const fetchData = async () => {
    try {
      const [res1, res2] = await Promise.all([
        fetch('/api/admissions/active', {
          headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
        }),
        fetch('/api/admissions/history', {
          headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
        }),
      ]);

      const data1 = await res1.json();
      const data2 = await res2.json();

      if (data1.success) setActiveAdmissions(data1.data);
      if (data2.success) setHistory(data2.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Inpatient Admissions & Discharges</h2>
          <p className="text-xs text-slate-500">Zero double-booking bed management and clinical discharge pipeline</p>
        </div>

        {hasRole('ADMIN', 'DOCTOR', 'RECEPTIONIST') && (
          <button
            onClick={() => setIsAdmitModalOpen(true)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>New Inpatient Admission</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('ACTIVE')}
          className={`pb-2 text-xs font-bold border-b-2 transition ${
            tab === 'ACTIVE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Active Inpatients ({activeAdmissions.length})
        </button>
        <button
          onClick={() => setTab('HISTORY')}
          className={`pb-2 text-xs font-bold border-b-2 transition ${
            tab === 'HISTORY' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Historical Discharges ({history.length})
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
            <tr>
              <th className="px-4 py-3">Admission No</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Ward & Bed</th>
              <th className="px-4 py-3">Diagnosis</th>
              <th className="px-4 py-3">Attending Physician</th>
              <th className="px-4 py-3">Admit Date</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(tab === 'ACTIVE' ? activeAdmissions : history).map((adm) => (
              <tr key={adm._id} className="hover:bg-slate-50/80 transition">
                <td className="px-4 py-3 font-mono font-bold text-blue-700">
                  {adm.admissionNumber}
                </td>
                <td className="px-4 py-3 font-bold text-slate-900">
                  {adm.patient?.fullName || 'Patient'}
                </td>
                <td className="px-4 py-3">
                  <span className="font-semibold text-slate-800">{adm.bed?.ward}</span> - {adm.bed?.bedNumber}
                </td>
                <td className="px-4 py-3 text-slate-700">{adm.initialDiagnosis}</td>
                <td className="px-4 py-3 text-slate-600">{adm.attendingDoctor?.fullName || 'Staff MD'}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(adm.admissionDate).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-right">
                  {adm.status === 'ACTIVE' ? (
                    hasRole('ADMIN', 'DOCTOR') ? (
                      <button
                        onClick={() => {
                          setSelectedAdmission(adm);
                          setIsDischargeModalOpen(true);
                        }}
                        className="rounded bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-sm"
                      >
                        Discharge
                      </button>
                    ) : (
                      <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        Inpatient Active
                      </span>
                    )
                  ) : (
                    <span className="text-[11px] font-bold text-slate-400">DISCHARGED</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DischargeModal
        isOpen={isDischargeModalOpen}
        onClose={() => setIsDischargeModalOpen(false)}
        admission={selectedAdmission}
        onSuccess={() => fetchData()}
      />

      <AdmissionModal
        isOpen={isAdmitModalOpen}
        onClose={() => setIsAdmitModalOpen(false)}
        onSuccess={() => fetchData()}
      />
    </div>
  );
}
