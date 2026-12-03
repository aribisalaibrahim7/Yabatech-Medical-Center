import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  RefreshCw,
  Plus,
  FileText,
  User,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LabView() {
  const { hasRole, token } = useAuth();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [patients, setPatients] = useState([]);
  const [newRequest, setNewRequest] = useState({
    patientId: '',
    testType: '',
    priority: 'ROUTINE',
    clinicalNotes: '',
  });

  const [selectedTestForResult, setSelectedTestForResult] = useState(null);
  const [resultData, setResultData] = useState({
    resultSummary: '',
    resultNotes: '',
    status: 'COMPLETED',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchLabTests = async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (filterStatus !== 'ALL') params.append('status', filterStatus);
      if (filterPriority !== 'ALL') params.append('priority', filterPriority);

      const res = await fetch(`/api/lab/tests?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setTests(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch lab tests');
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
    fetchLabTests();
  }, [filterStatus, filterPriority]);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!newRequest.patientId || !newRequest.testType) {
      alert('Please select a patient and specify the test type.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/lab/tests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify(newRequest),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to order lab test');
      }

      setTests((prev) => [data.data, ...prev]);
      setIsRequestModalOpen(false);
      setNewRequest({ patientId: '', testType: '', priority: 'ROUTINE', clinicalNotes: '' });
    } catch (err) {
      alert('Order Error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateResult = async (e) => {
    e.preventDefault();
    if (!resultData.resultSummary) {
      alert('Please enter findings/results summary.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/lab/tests/${selectedTestForResult._id}/result`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify(resultData),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to record results');
      }

      setTests((prev) =>
        prev.map((t) => (t._id === selectedTestForResult._id ? data.data : t))
      );
      setSelectedTestForResult(null);
      setResultData({ resultSummary: '', resultNotes: '', status: 'COMPLETED' });
    } catch (err) {
      alert('Result Error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTests = tests.filter((t) => {
    const pName = t.patient?.fullName || '';
    const reqNo = t.labRequestNumber || '';
    const type = t.testType || '';
    const q = searchQuery.toLowerCase();
    return pName.toLowerCase().includes(q) || reqNo.toLowerCase().includes(q) || type.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Pathology & Diagnostics Lab</h2>
          <p className="text-xs text-slate-500">Clinical test orders, specimen tracking & diagnostic result reporting</p>
        </div>

        <div className="flex items-center gap-2">
          {hasRole('ADMIN', 'DOCTOR') && (
            <button
              onClick={() => {
                fetchPatients();
                setIsRequestModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition"
            >
              <Plus className="h-4 w-4" />
              <span>Order Lab Test</span>
            </button>
          )}

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Priorities</option>
            <option value="ROUTINE">Routine</option>
            <option value="URGENT">Urgent</option>
            <option value="STAT">STAT / Critical</option>
          </select>

          <button
            onClick={fetchLabTests}
            className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 shadow-sm"
            title="Refresh Lab Tests"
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
          placeholder="Filter by patient name, lab order number, or test panel..."
          className="block w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-rose-500 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tests Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
            <tr>
              <th className="px-4 py-3">Order Number</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Diagnostic Panel</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Ordered By</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Findings Summary</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && tests.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-4 py-8 text-center text-slate-400 text-xs">
                  Loading laboratory records...
                </td>
              </tr>
            ) : filteredTests.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-4 py-8 text-center text-slate-400 text-xs">
                  No lab test orders found matching filters.
                </td>
              </tr>
            ) : (
              filteredTests.map((test) => {
                const isPending = test.status === 'PENDING';
                const isProcessing = test.status === 'PROCESSING';
                const isCompleted = test.status === 'COMPLETED';

                return (
                  <tr key={test._id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">
                      {test.labRequestNumber}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {test.patient?.fullName || 'Patient'}
                      <span className="block text-[10px] font-normal text-slate-400">
                        {test.patient?.patientId} ({test.patient?.bloodGroup || 'Blood: N/A'})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {test.testType}
                      {test.clinicalNotes && (
                        <span className="block text-[10px] font-normal text-slate-400 italic truncate max-w-xs">
                          Note: {test.clinicalNotes}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          test.priority === 'STAT'
                            ? 'bg-rose-100 text-rose-700 border border-rose-300 animate-pulse'
                            : test.priority === 'URGENT'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {test.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {test.requestedBy?.fullName || 'Physician'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-700'
                            : isProcessing
                            ? 'bg-blue-100 text-blue-700'
                            : test.status === 'CANCELLED'
                            ? 'bg-slate-100 text-slate-500'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {test.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 max-w-xs">
                      {test.resultSummary ? (
                        <div>
                          <p className="font-semibold text-slate-900 truncate">{test.resultSummary}</p>
                          {test.resultNotes && (
                            <p className="text-[10px] text-slate-400 truncate">{test.resultNotes}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Awaiting specimen analysis</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {hasRole('ADMIN', 'LAB_STAFF') && (isPending || isProcessing) ? (
                        <button
                          onClick={() => {
                            setSelectedTestForResult(test);
                            setResultData({
                              resultSummary: test.resultSummary || '',
                              resultNotes: test.resultNotes || '',
                              status: 'COMPLETED',
                            });
                          }}
                          className="rounded px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white border border-emerald-600 hover:bg-emerald-500 shadow-sm"
                        >
                          Record Results
                        </button>
                      ) : isCompleted ? (
                        <span className="text-[10px] text-emerald-600 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Reported</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium italic">Pending Lab</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Order Lab Test Modal */}
      {isRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Order Laboratory Diagnostic Test</h3>
              </div>
              <button
                onClick={() => setIsRequestModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient *</label>
                <select
                  required
                  value={newRequest.patientId}
                  onChange={(e) => setNewRequest({ ...newRequest, patientId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.fullName} ({p.patientId}) - Blood: {p.bloodGroup}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnostic Test Panel *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Full Blood Count (FBC), LFT, Electrolytes, Blood Culture"
                  value={newRequest.testType}
                  onChange={(e) => setNewRequest({ ...newRequest, testType: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority / Urgency</label>
                <select
                  value={newRequest.priority}
                  onChange={(e) => setNewRequest({ ...newRequest, priority: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                >
                  <option value="ROUTINE">Routine Standard</option>
                  <option value="URGENT">Urgent (Within 4 Hours)</option>
                  <option value="STAT">STAT / Critical Emergency</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Indications & Notes</label>
                <textarea
                  rows={2}
                  placeholder="Clinical reason, fever, suspected infection, drug monitoring..."
                  value={newRequest.clinicalNotes}
                  onChange={(e) => setNewRequest({ ...newRequest, clinicalNotes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {submitting ? 'Ordering...' : 'Submit Lab Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Results Modal */}
      {selectedTestForResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Report Diagnostic Findings</h3>
                  <p className="text-[10px] text-slate-500 font-mono">{selectedTestForResult.labRequestNumber} • {selectedTestForResult.testType}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTestForResult(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateResult} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnostic Findings Summary *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Quantitative values, reference ranges, abnormal flags..."
                  value={resultData.resultSummary}
                  onChange={(e) => setResultData({ ...resultData, resultSummary: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pathologist / Tech Notes</label>
                <textarea
                  rows={2}
                  placeholder="Specimen quality, follow-up recommendations..."
                  value={resultData.resultNotes}
                  onChange={(e) => setResultData({ ...resultData, resultNotes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Order Status</label>
                <select
                  value={resultData.status}
                  onChange={(e) => setResultData({ ...resultData, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                >
                  <option value="COMPLETED">Completed & Verified</option>
                  <option value="PROCESSING">Processing / Preliminary</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTestForResult(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {submitting ? 'Recording...' : 'Publish Findings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}