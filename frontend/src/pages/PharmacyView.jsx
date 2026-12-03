import React, { useState, useEffect } from 'react';
import { Pill, CheckCircle2, Search, RefreshCw, AlertCircle, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PharmacyView() {
  const { hasRole, token } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  // New Prescription Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [patients, setPatients] = useState([]);
  const [newRx, setNewRx] = useState({
    patientId: '',
    medicationName: '',
    dosage: '',
    frequency: 'Once Daily',
    duration: '7 Days',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      setError('');
      const query = filterStatus !== 'ALL' ? `?status=${filterStatus}` : '';
      const res = await fetch(`/api/pharmacy/prescriptions${query}`, {
        headers: { Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setPrescriptions(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch prescriptions');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const res = await fetch('/api/patients?limit=50', {
        headers: { Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success && data.data?.patients) {
        setPatients(data.data.patients);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, [filterStatus]);

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    if (!newRx.patientId || !newRx.medicationName || !newRx.dosage) {
      alert('Please fill in all required prescription details.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/pharmacy/prescriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify(newRx),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to issue prescription');
      }

      setPrescriptions((prev) => [data.data, ...prev]);
      setIsModalOpen(false);
      setNewRx({
        patientId: '',
        medicationName: '',
        dosage: '',
        frequency: 'Once Daily',
        duration: '7 Days',
        notes: '',
      });
    } catch (err) {
      alert('Prescription Error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (prescriptionId, currentStatus) => {
    if (!hasRole('ADMIN', 'PHARMACIST')) {
      alert('Dispensing authorization required: Only Pharmacists and Admins can fulfill prescriptions.');
      return;
    }

    try {
      setUpdatingId(prescriptionId);
      const nextStatus = currentStatus === 'PENDING' ? 'DISPENSED' : 'PENDING';
      const res = await fetch(`/api/pharmacy/prescriptions/${prescriptionId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setPrescriptions((prev) =>
          prev.map((p) => (p._id === prescriptionId ? data.data : p))
        );
      } else {
        throw new Error(data.message || 'Failed to update prescription status');
      }
    } catch (err) {
      alert('Error updating prescription: ' + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredPrescriptions = prescriptions.filter((rx) => {
    const patientName = rx.patient?.fullName || '';
    const med = rx.medicationName || '';
    const rxNo = rx.prescriptionNumber || '';
    const q = searchQuery.toLowerCase();
    return patientName.toLowerCase().includes(q) || med.toLowerCase().includes(q) || rxNo.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Clinical Pharmacy Console</h2>
          <p className="text-xs text-slate-500">Inpatient medication dispensary & prescription fulfillment tracking</p>
        </div>

        <div className="flex items-center gap-2">
          {hasRole('ADMIN', 'DOCTOR') && (
            <button
              onClick={() => {
                fetchPatients();
                setIsModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition"
            >
              <Plus className="h-4 w-4" />
              <span>New Prescription</span>
            </button>
          )}

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Only</option>
            <option value="DISPENSED">Dispensed Only</option>
          </select>

          {/* Refresh Button */}
          <button
            onClick={fetchPrescriptions}
            className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 shadow-sm"
            title="Refresh Prescriptions"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
          <Search className="h-4 w-4 text-slate-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter prescriptions by patient, medication name, or Rx number..."
          className="block w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-500 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
            <tr>
              <th className="px-4 py-3">Rx Number</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Prescribed Medication</th>
              <th className="px-4 py-3">Dosage & Frequency</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">Fulfillment Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && prescriptions.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-slate-400 text-xs">
                  Loading dispensary records...
                </td>
              </tr>
            ) : filteredPrescriptions.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-slate-400 text-xs">
                  No prescriptions found matching query.
                </td>
              </tr>
            ) : (
              filteredPrescriptions.map((rx) => {
                const patientName = rx.patient?.fullName || 'Inpatient';
                const isPending = rx.status === 'PENDING';
                const isUpdating = updatingId === rx._id;

                return (
                  <tr key={rx._id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">
                      {rx.prescriptionNumber || 'RX-PENDING'}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {patientName}
                    </td>
                    <td className="px-4 py-3 font-semibold text-blue-900">
                      {rx.medicationName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {rx.dosage} • {rx.frequency}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{rx.duration}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          rx.status === 'DISPENSED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {rx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {hasRole('ADMIN', 'PHARMACIST') ? (
                        <button
                          disabled={isUpdating}
                          onClick={() => toggleStatus(rx._id, rx.status)}
                          className={`rounded px-2.5 py-1 text-xs font-semibold border transition shadow-sm ${
                            isPending
                              ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-500'
                              : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                          } disabled:opacity-50`}
                        >
                          {isUpdating ? 'Updating...' : isPending ? 'Dispense Rx' : 'Mark Pending'}
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium italic">View Only</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* New Prescription Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <Pill className="h-5 w-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Issue New Clinical Prescription</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePrescription} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient *</label>
                <select
                  required
                  value={newRx.patientId}
                  onChange={(e) => setNewRx({ ...newRx, patientId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.fullName} ({p.patientId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Medication Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amoxicillin, Paracetamol, Metformin"
                  value={newRx.medicationName}
                  onChange={(e) => setNewRx({ ...newRx, medicationName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dosage *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 500mg, 10ml, 1 Tab"
                    value={newRx.dosage}
                    onChange={(e) => setNewRx({ ...newRx, dosage: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Frequency</label>
                  <select
                    value={newRx.frequency}
                    onChange={(e) => setNewRx({ ...newRx, frequency: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                  >
                    <option value="Once Daily">Once Daily (QD)</option>
                    <option value="Twice Daily (BID)">Twice Daily (BID)</option>
                    <option value="Three Times Daily (TID)">Three Times Daily (TID)</option>
                    <option value="Four Times Daily (QID)">Four Times Daily (QID)</option>
                    <option value="Every 4-6 Hours PRN">PRN (As Needed)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                <input
                  type="text"
                  placeholder="e.g. 5 Days, 2 Weeks, Ongoing"
                  value={newRx.duration}
                  onChange={(e) => setNewRx({ ...newRx, duration: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Instructions / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Take after meals, do not crush..."
                  value={newRx.notes}
                  onChange={(e) => setNewRx({ ...newRx, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {submitting ? 'Prescribing...' : 'Sign & Prescribe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}