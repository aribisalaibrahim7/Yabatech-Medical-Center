import React, { useState, useEffect, useRef } from 'react';
import { QrCode, ShieldAlert, ShieldCheck, HeartPulse, Check, X, Camera, CameraOff, AlertCircle, RefreshCw } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { useAuth } from '../context/AuthContext';

export default function QRScannerModal({ isOpen, onClose }) {
  const { token } = useAuth();
  const [scanMode, setScanMode] = useState('camera'); // 'camera' | 'manual'
  const [hashInput, setHashInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [clinicalSummary, setClinicalSummary] = useState(null);
  const [error, setError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setClinicalSummary(null);
      setError('');
      setCameraError('');
      setHashInput('');
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && scanMode === 'camera' && !cameraActive && !clinicalSummary) {
      // Delay slightly to ensure DOM container #html5qr-reader is mounted
      const timer = setTimeout(() => {
        startCamera();
      }, 300);
      return () => clearTimeout(timer);
    } else if (scanMode === 'manual' && cameraActive) {
      stopCamera();
    }
  }, [isOpen, scanMode]);

  const startCamera = async () => {
    setCameraError('');
    try {
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          scannerRef.current.clear();
        } catch (_) {}
      }
      const qrReader = new Html5Qrcode('html5qr-reader');
      scannerRef.current = qrReader;

      await qrReader.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 220, height: 220 },
        },
        (decodedText) => {
          stopCamera();
          setHashInput(decodedText);
          handleLookup(decodedText);
        },
        () => {
          // ignore scan frame errors
        }
      );
      setCameraActive(true);
    } catch (err) {
      console.warn('Camera initialization notice:', err);
      setCameraActive(false);
      setCameraError(err?.message || 'Camera unavailable or permission denied. Please paste hash manually.');
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch (err) {
        console.warn('Camera stop notice:', err);
      }
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  const handleLookup = async (codeToScan) => {
    const code = codeToScan || hashInput;
    if (!code) return;

    setError('');
    setLoading(true);
    setClinicalSummary(null);

    try {
      const authToken = token || localStorage.getItem('ehr_token');
      const headers = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/qr/scan', {
        method: 'POST',
        headers,
        body: JSON.stringify({ qrCodeData: code }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'QR Scan resolution failed');
      }

      setClinicalSummary(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Cryptographic QR Clinical Identity Scanner</h3>
              <p className="text-xs text-slate-500">Zero-PII Emergency Triage & Authorized Clinical Access</p>
            </div>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Container */}
        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Privacy Protection Notice */}
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Zero PII Leakage Architecture</p>
              <p className="text-[11px] text-emerald-700">
                Unauthenticated scans yield strictly sanitized emergency indicators (Blood Group, Genotype, Allergies). Full medical records require authorized clinical staff session.
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => { setScanMode('camera'); setClinicalSummary(null); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-md transition ${
                scanMode === 'camera' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Camera Scanner</span>
            </button>
            <button
              type="button"
              onClick={() => { setScanMode('manual'); stopCamera(); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-md transition ${
                scanMode === 'manual' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Manual Hash Input</span>
            </button>
          </div>

          {/* Camera Viewport */}
          {scanMode === 'camera' && !clinicalSummary && (
            <div className="space-y-2">
              <div className="relative w-full rounded-xl overflow-hidden bg-slate-950 min-h-[220px] flex items-center justify-center border border-slate-800 shadow-inner">
                {/* Dedicated mount point for html5-qrcode library — must not have React child nodes to avoid removeChild conflicts */}
                <div
                  id="html5qr-reader"
                  ref={containerRef}
                  className="w-full h-full"
                />

                {!cameraActive && (
                  <div className="absolute inset-0 p-4 text-center text-xs text-slate-400 flex items-center justify-center bg-slate-950/80 pointer-events-auto">
                    {cameraError ? (
                      <div className="space-y-2">
                        <CameraOff className="h-6 w-6 text-amber-400 mx-auto" />
                        <p className="text-rose-300 font-semibold">{cameraError}</p>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="rounded bg-slate-800 hover:bg-slate-700 px-3 py-1 text-white text-[11px] font-bold"
                        >
                          Retry Camera
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 justify-center">
                        <RefreshCw className="h-4 w-4 animate-spin text-blue-400" />
                        <span>Initializing camera video feed...</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <p className="text-[11px] text-center text-slate-400">
                Point your camera at a patient ID badge QR code to automatically scan.
              </p>
            </div>
          )}

          {/* Manual Input Mode */}
          {scanMode === 'manual' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Patient QR SHA-256 Hash Data
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Paste SHA-256 hash..."
                  value={hashInput}
                  onChange={(e) => setHashInput(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => handleLookup()}
                  disabled={loading || !hashInput}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50 shadow-sm transition"
                >
                  {loading ? 'Resolving...' : 'Resolve'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Clinical Overview Card */}
          {clinicalSummary && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              {/* Access Mode Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    {clinicalSummary.fullName || `Patient: ${clinicalSummary.patientId}`}
                  </h4>
                  <p className="text-xs font-mono text-blue-600 font-semibold">{clinicalSummary.patientId}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      clinicalSummary.accessLevel === 'STAFF_AUTHENTICATED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {clinicalSummary.accessLevel === 'STAFF_AUTHENTICATED'
                      ? 'STAFF VERIFIED'
                      : 'ZERO-PII EMERGENCY'}
                  </span>
                </div>
              </div>

              {/* Critical Indicators Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="rounded-lg bg-white p-2 border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-bold">BLOOD GROUP</span>
                  <span className="text-sm font-black text-rose-600">{clinicalSummary.bloodGroup}</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-bold">GENOTYPE</span>
                  <span className="text-sm font-black text-amber-600">{clinicalSummary.genotype}</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-bold">CURRENT STATUS</span>
                  <span className="text-xs font-bold text-slate-800">{clinicalSummary.currentStatus}</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-bold">CARD STATUS</span>
                  <span className="text-xs font-bold text-emerald-600">{clinicalSummary.cardStatus}</span>
                </div>
              </div>

              {/* Critical Allergies Alert */}
              {clinicalSummary.allergies && clinicalSummary.allergies.length > 0 ? (
                <div className="rounded-lg bg-rose-100/70 border border-rose-300 p-2.5 text-xs text-rose-800 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-rose-600 flex-shrink-0" />
                  <div>
                    <span className="font-bold">CRITICAL ALLERGIES: </span>
                    <span>{clinicalSummary.allergies.join(', ')}</span>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-500 bg-white p-2 rounded border border-slate-200">
                  No known drug allergies reported.
                </div>
              )}

              {/* Authenticated Staff Extended Fields */}
              {clinicalSummary.accessLevel === 'STAFF_AUTHENTICATED' ? (
                <>
                  {clinicalSummary.existingConditions && clinicalSummary.existingConditions.length > 0 && (
                    <div className="text-xs text-slate-700 bg-white p-2 rounded border border-slate-200">
                      <span className="font-bold">Chronic Conditions: </span>
                      <span>{clinicalSummary.existingConditions.join(', ')}</span>
                    </div>
                  )}

                  {clinicalSummary.location && (
                    <div className="rounded-lg bg-blue-50 border border-blue-200 p-2 text-xs text-blue-900">
                      <span className="font-bold">Inpatient Location: </span>
                      <span>
                        {clinicalSummary.location.ward} Ward • Room {clinicalSummary.location.roomNumber} • Bed {clinicalSummary.location.bedNumber}
                      </span>
                    </div>
                  )}

                  {clinicalSummary.recentVitals && (
                    <div className="rounded-lg bg-white border border-slate-200 p-2 text-xs">
                      <span className="font-bold text-slate-700 block mb-1">Latest Clinical Vitals:</span>
                      <div className="grid grid-cols-3 gap-1 text-[11px] text-slate-600">
                        <span>BP: <strong>{clinicalSummary.recentVitals.bloodPressure}</strong></span>
                        <span>Pulse: <strong>{clinicalSummary.recentVitals.pulseRate} bpm</strong></span>
                        <span>SpO2: <strong>{clinicalSummary.recentVitals.oxygenSaturation}%</strong></span>
                      </div>
                    </div>
                  )}

                  {clinicalSummary.emergencyContact && (
                    <div className="text-xs text-slate-600 border-t border-slate-200 pt-2 flex justify-between">
                      <span>
                        Emergency Contact ({clinicalSummary.emergencyContact.relationship}):{' '}
                        <strong className="text-slate-800">{clinicalSummary.emergencyContact.phone}</strong>
                      </span>
                      <span className="text-[10px] text-slate-400">Verified by {clinicalSummary.verifiedBy}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-[11px] text-slate-500 bg-amber-50/70 border border-amber-200 p-2.5 rounded-lg flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span>
                    Demographic PII, residential contact, and full medical chart are protected and omitted from public scan.
                  </span>
                </div>
              )}

              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => {
                    setClinicalSummary(null);
                    setHashInput('');
                    if (scanMode === 'camera') startCamera();
                  }}
                  className="rounded bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-semibold shadow-sm"
                >
                  Scan Another Card
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
