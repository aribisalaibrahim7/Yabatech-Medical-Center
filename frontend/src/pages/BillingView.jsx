import React, { useState, useEffect } from 'react';
import { Receipt, Banknote, CheckCircle2, RefreshCw, AlertCircle, Search, CreditCard, ShieldCheck, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function BillingView() {
  const { hasRole, token } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [settling, setSettling] = useState(false);

  // New Invoice Modal
  const [isNewInvoiceOpen, setIsNewInvoiceOpen] = useState(false);
  const [patients, setPatients] = useState([]);
  const [newInv, setNewInv] = useState({
    patientId: '',
    encounterCategory: '',
    amount: '',
    notes: '',
  });
  const [creatingInvoice, setCreatingInvoice] = useState(false);

  const fetchBillingData = async () => {
    try {
      setLoading(true);
      setError('');
      const authHeader = { Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}` };
      const statusParam = filterStatus !== 'ALL' ? `?status=${filterStatus}` : '';

      const [invRes, sumRes] = await Promise.all([
        fetch(`/api/billing/invoices${statusParam}`, { headers: authHeader }),
        fetch('/api/billing/summary', { headers: authHeader }),
      ]);

      const invData = await invRes.json();
      const sumData = await sumRes.json();

      if (invData.success && invData.data) setInvoices(invData.data);
      if (sumData.success && sumData.data) setSummary(sumData.data);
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
    fetchBillingData();
  }, [filterStatus]);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!newInv.patientId || !newInv.encounterCategory || !newInv.amount) {
      alert('Please fill in all required invoice details.');
      return;
    }

    try {
      setCreatingInvoice(true);
      const res = await fetch('/api/billing/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({
          ...newInv,
          amount: Number(newInv.amount),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to generate invoice');
      }

      setInvoices((prev) => [data.data, ...prev]);
      setIsNewInvoiceOpen(false);
      setNewInv({ patientId: '', encounterCategory: '', amount: '', notes: '' });
      fetchBillingData();
    } catch (err) {
      alert('Invoice Error: ' + err.message);
    } finally {
      setCreatingInvoice(false);
    }
  };

  const handleSettle = async (invoice, nextStatus = 'CLEARED') => {
    if (!hasRole('ADMIN', 'ACCOUNTANT')) {
      alert('Billing authorization required: Only Accountants and Admins can clear hospital settlements.');
      return;
    }

    try {
      setSettling(true);
      const res = await fetch(`/api/billing/invoices/${invoice._id}/settle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({
          status: nextStatus,
          paymentMethod: paymentMethod,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setInvoices((prev) =>
          prev.map((i) => (i._id === invoice._id ? data.data : i))
        );
        setSelectedInvoice(null);
        fetchBillingData();
      } else {
        throw new Error(data.message || 'Failed to settle invoice');
      }
    } catch (err) {
      alert('Error updating invoice: ' + err.message);
    } finally {
      setSettling(false);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const pName = inv.patient?.fullName || '';
    const num = inv.invoiceNumber || '';
    const cat = inv.encounterCategory || '';
    const q = searchQuery.toLowerCase();
    return pName.toLowerCase().includes(q) || num.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Hospital Billing & Settlement</h2>
          <p className="text-xs text-slate-500">Inpatient discharge account clearance and financial audit ledger</p>
        </div>

        <div className="flex items-center gap-2">
          {hasRole('ADMIN', 'ACCOUNTANT') && (
            <button
              onClick={() => {
                fetchPatients();
                setIsNewInvoiceOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition"
            >
              <Plus className="h-4 w-4" />
              <span>Create Invoice</span>
            </button>
          )}

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Invoices</option>
            <option value="PENDING">Pending Settlement</option>
            <option value="CLEARED">Cleared / Settled</option>
          </select>

          <button
            onClick={fetchBillingData}
            className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 shadow-sm"
            title="Refresh Ledger"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Billed Revenue</span>
              <Banknote className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-xl font-black text-slate-900 mt-1">
              ₦ {(summary.totalRevenue + summary.pendingRevenue).toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">{summary.totalInvoices} Total Inpatient Encounters</p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Cleared Collections</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-xl font-black text-emerald-700 mt-1">
              ₦ {summary.totalRevenue?.toLocaleString()}
            </p>
            <p className="text-[11px] text-emerald-600 mt-0.5">Paid & Settled Accounts</p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Pending Receivables</span>
              <AlertCircle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-xl font-black text-amber-700 mt-1">
              ₦ {summary.pendingRevenue?.toLocaleString()}
            </p>
            <p className="text-[11px] text-amber-600 mt-0.5">Awaiting Discharge Payment</p>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
          <Search className="h-4 w-4 text-slate-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by invoice number, patient, or procedure description..."
          className="block w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-500 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Invoices Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Encounter / Stay Category</th>
              <th className="px-4 py-3">Billed Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Settlement Detail</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && invoices.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-slate-400 text-xs">
                  Loading financial records...
                </td>
              </tr>
            ) : filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-slate-400 text-xs">
                  No invoices found matching criteria.
                </td>
              </tr>
            ) : (
              filteredInvoices.map((inv) => {
                const isCleared = inv.status === 'CLEARED';

                return (
                  <tr key={inv._id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {inv.patient?.fullName || 'Inpatient'}
                      <span className="block text-[10px] font-normal text-slate-400">
                        {inv.patient?.patientId}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {inv.encounterCategory}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      ₦ {inv.amount?.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isCleared
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-[11px]">
                      {isCleared ? (
                        <div>
                          <span className="font-semibold text-slate-700">{inv.paymentMethod}</span>
                          {inv.paidAt && (
                            <span className="block text-[10px] text-slate-400">
                              {new Date(inv.paidAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-amber-600 font-semibold italic">Unsettled</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {hasRole('ADMIN', 'ACCOUNTANT') && !isCleared ? (
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="rounded px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white border border-emerald-600 hover:bg-emerald-500 shadow-sm transition"
                        >
                          Settle Invoice
                        </button>
                      ) : isCleared ? (
                        <span className="text-[10px] text-emerald-600 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Cleared</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium italic">Pending Finance</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create Invoice Modal */}
      {isNewInvoiceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Generate New Hospital Invoice</h3>
              </div>
              <button
                onClick={() => setIsNewInvoiceOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient *</label>
                <select
                  required
                  value={newInv.patientId}
                  onChange={(e) => setNewInv({ ...newInv, patientId: e.target.value })}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Encounter / Category *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ICU Stay (Day 2), Outpatient Consultation, Lab Panels"
                  value={newInv.encounterCategory}
                  onChange={(e) => setNewInv({ ...newInv, encounterCategory: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₦ NGN) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  placeholder="e.g. 25000"
                  value={newInv.amount}
                  onChange={(e) => setNewInv({ ...newInv, amount: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Billing Notes</label>
                <textarea
                  rows={2}
                  placeholder="Itemized codes, insurer reference, bed rate notes..."
                  value={newInv.notes}
                  onChange={(e) => setNewInv({ ...newInv, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewInvoiceOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingInvoice}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {creatingInvoice ? 'Generating...' : 'Generate Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settle / Payment Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Inpatient Settlement</h3>
                <p className="text-xs text-slate-500">{selectedInvoice.invoiceNumber} • {selectedInvoice.patient?.fullName}</p>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex justify-between items-center">
                <span className="text-xs text-slate-600">Total Settlement Balance:</span>
                <span className="text-lg font-black text-slate-900 font-mono">
                  ₦ {selectedInvoice.amount?.toLocaleString()}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="CARD">POS / Debit Card</option>
                  <option value="INSURANCE">NHIA / HMO Health Insurance</option>
                  <option value="CASH">Hospital Cashier Desk (Cash)</option>
                  <option value="TRANSFER">Bank Transfer (NIP / Instant)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={settling}
                onClick={() => handleSettle(selectedInvoice, 'CLEARED')}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 shadow-sm disabled:opacity-50"
              >
                {settling ? 'Recording...' : 'Confirm Settlement Clearance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}