import React, { useState, useEffect } from 'react';
import { Search, User, QrCode, FileText, Plus, ShieldCheck } from 'lucide-react';
import DigitalIdCard from '../components/DigitalIdCard';

export default function PatientsList({ onSelectPatient, onOpenNewPatient }) {
  const [patients, setPatients] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedCardPatient, setSelectedCardPatient] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchPatients = async (searchTerm = '') => {
    try {
      setLoading(true);
      const url = searchTerm ? `/api/patients?query=${encodeURIComponent(searchTerm)}` : '/api/patients';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setPatients(data.data.patients || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPatients(query);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Patient Directory</h2>
          <p className="text-xs text-slate-500">Master patient index with deterministic IDs and QR badges</p>
        </div>

        <button
          onClick={onOpenNewPatient}
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>Register New Patient</span>
        </button>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, HOSP ID, or phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Search
        </button>
      </form>

      {/* Patients Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">Patient Details</th>
                <th className="px-4 py-3">Identifier</th>
                <th className="px-4 py-3">Blood / Genotype</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patients.map((pat) => (
                <tr key={pat._id} className="hover:bg-slate-50/80 transition">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 overflow-hidden flex-shrink-0 flex items-center justify-center font-bold text-[11px]">
                        {pat.photoUrl ? (
                          <img
                            src={pat.photoUrl}
                            alt={pat.fullName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>
                            {(pat.fullName || 'PT')
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((part) => part[0].toUpperCase())
                              .join('')}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 hover:text-blue-600 cursor-pointer" onClick={() => onSelectPatient(pat)}>
                          {pat.fullName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {pat.gender} • DOB {new Date(pat.dob).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 font-mono font-bold text-blue-700">
                    {pat.patientId}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                        {pat.bloodGroup}
                      </span>
                      <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                        {pat.genotype}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-slate-600 font-mono">
                    {pat.phone}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        pat.currentStatus === 'ADMITTED'
                          ? 'bg-rose-100 text-rose-700'
                          : pat.currentStatus === 'DISCHARGED'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {pat.currentStatus}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setSelectedCardPatient(pat)}
                        className="rounded bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                        title="View Digital ID Badge"
                      >
                        <QrCode className="h-4 w-4 text-blue-600" />
                      </button>
                      <button
                        onClick={() => onSelectPatient(pat)}
                        className="rounded bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Medical File
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ID Badge Quick Modal */}
      {selectedCardPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 relative max-w-sm w-full">
            <button
              onClick={() => setSelectedCardPatient(null)}
              className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
            <DigitalIdCard
              patient={selectedCardPatient}
              onCardReplaced={(updated) => {
                setSelectedCardPatient(updated);
                fetchPatients();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
