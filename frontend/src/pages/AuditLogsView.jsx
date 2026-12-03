import React, { useState, useEffect } from 'react';
import { ShieldAlert, RefreshCw, Filter } from 'lucide-react';

export default function AuditLogsView() {
  const [logs, setLogs] = useState([]);
  const [filterAction, setFilterAction] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const url = filterAction ? `/api/audit-logs?action=${filterAction}` : '/api/audit-logs';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setLogs(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [filterAction]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">System Compliance Audit Trail</h2>
          <p className="text-xs text-slate-500">Immutable read/write/admission logging across all authenticated sessions</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="rounded-lg border border-slate-300 p-2 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value="">All Actions</option>
            <option value="REGISTER_PATIENT">REGISTER_PATIENT</option>
            <option value="ADMIT_PATIENT">ADMIT_PATIENT</option>
            <option value="DISCHARGE_PATIENT">DISCHARGE_PATIENT</option>
            <option value="REPLACE_ID_CARD">REPLACE_ID_CARD</option>
            <option value="SCAN_QR_CLINICAL_LOOKUP">SCAN_QR_CLINICAL_LOOKUP</option>
            <option value="CREATE_MEDICAL_RECORD">CREATE_MEDICAL_RECORD</option>
          </select>

          <button
            onClick={fetchLogs}
            className="p-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action Event</th>
              <th className="px-4 py-3">User & Role</th>
              <th className="px-4 py-3">Target Resource</th>
              <th className="px-4 py-3">IP Address</th>
              <th className="px-4 py-3">Event Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log._id} className="hover:bg-slate-50/80 transition">
                <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <span className="font-bold font-mono text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded text-[10px]">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-bold text-slate-800">{log.username}</span>{' '}
                  <span className="text-[10px] text-slate-400">({log.role})</span>
                </td>
                <td className="px-4 py-3 font-medium text-slate-700">{log.targetResource}</td>
                <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">{log.ipAddress}</td>
                <td className="px-4 py-3 text-slate-600 font-mono text-[11px] max-w-xs truncate">
                  {JSON.stringify(log.details)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
