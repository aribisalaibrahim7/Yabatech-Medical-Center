import React, { useState } from 'react';
import QRCode from 'react-qr-code';
import { Printer, RefreshCw, ShieldCheck, HeartPulse, AlertTriangle, Calendar, User, Phone } from 'lucide-react';

export default function DigitalIdCard({ patient, onCardReplaced }) {
  const [replacing, setReplacing] = useState(false);
  const [replaceReason, setReplaceReason] = useState('Lost physical card');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!patient) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleReplaceCard = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`/api/patients/${patient._id}/replace-card`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({ reason: replaceReason }),
      });
      const data = await res.json();
      if (res.ok && data.success && onCardReplaced) {
        onCardReplaced(data.data);
        setIsModalOpen(false);
      } else {
        throw new Error(data.message || 'Failed to reissue patient card');
      }
    } catch (err) {
      console.error('Card replace error:', err);
      setError(err.message || 'Failed to replace card. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formattedDob = new Date(patient.dob).toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const initials = (patient.fullName || 'PT')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Action Buttons Header */}
      <div className="no-print flex items-center justify-between w-full max-w-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Digital Patient ID Badge</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 border border-slate-300 transition shadow-sm"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            <span>Print Card</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100 border border-amber-300 transition shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
            <span>Replace Card</span>
          </button>
        </div>
      </div>

      {/* ISO CR80 standard 3.5" x 2.2" ratio Badge */}
      <div
        className="print-area relative w-[340px] h-[214px] rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white p-3.5 shadow-xl border border-slate-700/50 flex flex-col justify-between overflow-hidden select-none"
        style={{ aspectRatio: '3.5 / 2.2' }}
      >
        {/* Background Decorative Emblem */}
        <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-blue-500/10 blur-xl pointer-events-none"></div>

        {/* Card Header */}
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">🏥</span>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-white leading-none">
                Yabatech Medical Center
              </p>
              <p className="text-[8px] text-blue-300 font-medium tracking-wide">YABA, LAGOS • NIGERIA HEALTH ID</p>
            </div>
          </div>
          <span className="rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-1.5 py-0.5 text-[9px] font-bold">
            {patient.cardStatus || 'ACTIVE'}
          </span>
        </div>

        {/* Card Body */}
        <div className="flex items-center gap-3 py-1">
          {/* Patient Photo / Avatar */}
          <div className="h-16 w-16 rounded-xl border border-blue-400/40 overflow-hidden bg-slate-800 flex-shrink-0 shadow-inner flex items-center justify-center">
            {patient.photoUrl ? (
              <img
                src={patient.photoUrl}
                alt={patient.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-lg font-black text-blue-300 tracking-wider">{initials}</span>
            )}
          </div>

          {/* Demographic Data */}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white truncate">{patient.fullName}</p>
            <p className="text-[10px] font-mono text-blue-300 tracking-wider font-semibold">{patient.patientId}</p>

            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-1 text-[9px] text-slate-300">
              <div>
                <span className="text-slate-400">DOB:</span> <span className="font-semibold text-white">{formattedDob}</span>
              </div>
              <div>
                <span className="text-slate-400">Sex:</span> <span className="font-semibold text-white">{patient.gender}</span>
              </div>
              <div>
                <span className="text-slate-400">Blood:</span>{' '}
                <span className="font-bold text-rose-400 bg-rose-950/60 px-1 rounded border border-rose-800/40">
                  {patient.bloodGroup}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Genotype:</span>{' '}
                <span className="font-bold text-amber-300 bg-amber-950/60 px-1 rounded border border-amber-800/40">
                  {patient.genotype}
                </span>
              </div>
            </div>
          </div>

          {/* Dynamic QR Code Hash */}
          <div className="bg-white p-1 rounded-lg flex-shrink-0 shadow-md">
            <QRCode
              value={patient.qrCodeData || patient.patientId}
              size={56}
              level="M"
            />
          </div>
        </div>

        {/* Card Footer */}
        <div className="border-t border-slate-700/60 pt-1.5 flex items-center justify-between text-[8px] text-slate-400">
          <span>STATUS: {patient.currentStatus}</span>
          <span className="font-mono truncate max-w-[170px] text-slate-500">HASH: {patient.qrCodeData?.substring(0, 16)}...</span>
        </div>
      </div>

      {/* Replace Card Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Replace Patient ID Card</h3>
                <p className="text-xs text-slate-500">Reissues badge with a fresh cryptographic SHA-256 hash.</p>
              </div>
            </div>
            {error && (
              <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-500 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3 mb-5">
              <p className="text-xs text-slate-600">
                Current active card for <strong>{patient.fullName}</strong> ({patient.patientId}) will be revoked and marked as <span className="text-amber-600 font-bold">REPLACED</span>. Any previous QR code scans will no longer resolve.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Reissuance</label>
                <select
                  value={replaceReason}
                  onChange={(e) => setReplaceReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Lost physical card">Lost physical card</option>
                  <option value="Damaged barcode / unreadable">Damaged barcode / unreadable</option>
                  <option value="Stolen identity card">Stolen identity card</option>
                  <option value="Routine security cycle">Routine security reissuance</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleReplaceCard}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 shadow-sm disabled:opacity-50"
              >
                {loading ? 'Reissuing...' : 'Confirm Reissuance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
