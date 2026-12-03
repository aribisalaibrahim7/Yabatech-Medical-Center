import React, { useState, useEffect } from 'react';
import { BedDouble, CheckCircle2, User, AlertCircle, RefreshCw, Settings2, ShieldCheck, Wrench, Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function InteractiveBedGrid({ onSelectAvailableBed, onSelectOccupiedBed, refreshKey }) {
  const { hasRole, token } = useAuth();
  const [bedsData, setBedsData] = useState({ total: 0, grouped: {}, beds: [] });
  const [selectedWard, setSelectedWard] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [editingBed, setEditingBed] = useState(null);
  const [newStatus, setNewStatus] = useState('AVAILABLE');
  const [updating, setUpdating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const fetchBeds = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/beds/grid', {
        headers: { Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setBedsData(data.data);
      }
    } catch (err) {
      console.error('Error fetching bed grid:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBeds();
  }, [refreshKey]);

  const wards = Object.keys(bedsData.grouped || {});

  const getFilteredBeds = (wardName) => {
    let list = bedsData.grouped[wardName] || [];
    if (filterStatus !== 'ALL') {
      list = list.filter((b) => b.status === filterStatus);
    }
    return list;
  };

  const handleUpdateBedStatus = async () => {
    if (!editingBed) return;
    try {
      setUpdating(true);
      setStatusMessage('');
      const res = await fetch(`/api/beds/${editingBed._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        // Update local state smoothly
        setBedsData((prev) => {
          const updatedBeds = prev.beds.map((b) => (b._id === editingBed._id ? { ...b, status: newStatus } : b));
          const updatedGrouped = { ...prev.grouped };
          if (updatedGrouped[editingBed.ward]) {
            updatedGrouped[editingBed.ward] = updatedGrouped[editingBed.ward].map((b) =>
              b._id === editingBed._id ? { ...b, status: newStatus } : b
            );
          }
          return { ...prev, beds: updatedBeds, grouped: updatedGrouped };
        });
        setEditingBed(null);
      } else {
        setStatusMessage(data.message || 'Failed to update bed status');
      }
    } catch (err) {
      setStatusMessage(err.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Grid Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <BedDouble className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Hospital Bed Occupancy Matrix</h2>
            <p className="text-xs text-slate-500">Live ward status, maintenance administration & allocation mutex</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Ward filter */}
          <select
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Wards ({wards.length})</option>
            {wards.map((w) => (
              <option key={w} value={w}>
                {w} Ward
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="ALL">All Bed Statuses</option>
            <option value="AVAILABLE">Available Only</option>
            <option value="OCCUPIED">Occupied Only</option>
            <option value="RESERVED">Reserved</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>

          <button
            onClick={fetchBeds}
            className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 shadow-sm"
            title="Refresh bed grid"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 px-2 text-xs font-medium text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-emerald-500"></span>
          AVAILABLE (Click to Admit)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-rose-500"></span>
          OCCUPIED (Inpatient Active)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-amber-500"></span>
          RESERVED (Staff Hold)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-slate-400"></span>
          MAINTENANCE (Disinfection / Repair)
        </span>
      </div>

      {/* Ward Cards */}
      {wards
        .filter((w) => selectedWard === 'ALL' || selectedWard === w)
        .map((wardName) => {
          const wardBeds = getFilteredBeds(wardName);
          const availableCount = (bedsData.grouped[wardName] || []).filter((b) => b.status === 'AVAILABLE').length;
          const totalWardBeds = (bedsData.grouped[wardName] || []).length;

          return (
            <div key={wardName} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-800">{wardName} Ward</h3>
                  <span className="text-xs text-slate-400">({wardBeds.length} beds shown)</span>
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  <span className="text-emerald-600 font-bold">{availableCount}</span> of {totalWardBeds} Available
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {wardBeds.map((bed) => {
                  const isAvailable = bed.status === 'AVAILABLE';
                  const isOccupied = bed.status === 'OCCUPIED';
                  const isReserved = bed.status === 'RESERVED';
                  const isMaintenance = bed.status === 'MAINTENANCE';
                  const patientInfo = bed.currentAdmission?.patient;

                  return (
                    <div
                      key={bed._id}
                      className={`relative rounded-xl border p-3.5 transition flex flex-col justify-between select-none shadow-sm ${
                        isAvailable
                          ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-400 hover:bg-emerald-50 cursor-pointer'
                          : isOccupied
                          ? 'border-rose-200 bg-rose-50/30 hover:border-rose-400 hover:bg-rose-50 cursor-pointer'
                          : isReserved
                          ? 'border-amber-200 bg-amber-50/40 hover:border-amber-400 cursor-pointer'
                          : 'border-slate-200 bg-slate-100/70 hover:border-slate-300 cursor-pointer'
                      }`}
                      onClick={() => {
                        if (isAvailable && onSelectAvailableBed) {
                          onSelectAvailableBed(bed);
                        } else if (isOccupied && onSelectOccupiedBed) {
                          onSelectOccupiedBed(bed);
                        } else if (!isOccupied && hasRole('ADMIN', 'NURSE', 'DOCTOR')) {
                          setEditingBed(bed);
                          setNewStatus(bed.status);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{bed.bedNumber}</span>
                        <div className="flex items-center gap-1.5">
                          {!isOccupied && hasRole('ADMIN', 'NURSE', 'DOCTOR') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingBed(bed);
                                setNewStatus(bed.status);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
                              title="Update Bed Status (Reserved / Maintenance / Available)"
                            >
                              <Settings2 className="h-3 w-3" />
                            </button>
                          )}
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isAvailable
                                ? 'bg-emerald-500 shadow-sm shadow-emerald-400 animate-pulse'
                                : isOccupied
                                ? 'bg-rose-500'
                                : isReserved
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                          ></span>
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-500 mt-1">Room {bed.roomNumber}</p>

                      <div className="mt-3 pt-2 border-t border-slate-200/60">
                        {isOccupied ? (
                          <div>
                            <p className="text-[11px] font-bold text-slate-900 truncate">
                              {patientInfo?.fullName || 'Occupied'}
                            </p>
                            <p className="text-[9px] font-mono text-rose-600 font-semibold truncate">
                              {patientInfo?.patientId || 'Admission Active'}
                            </p>
                          </div>
                        ) : isAvailable ? (
                          <div className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Admit Patient</span>
                          </div>
                        ) : isReserved ? (
                          <div className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                            <Bookmark className="h-3 w-3" />
                            <span>RESERVED</span>
                          </div>
                        ) : (
                          <div className="text-[10px] font-bold text-slate-600 flex items-center gap-1">
                            <Wrench className="h-3 w-3" />
                            <span>MAINTENANCE</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

      {/* Bed Status Update Modal */}
      {editingBed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                <Settings2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Bed Status Administration</h3>
                <p className="text-xs text-slate-500">{editingBed.ward} Ward • Bed {editingBed.bedNumber}</p>
              </div>
            </div>

            {statusMessage && (
              <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                {statusMessage}
              </div>
            )}

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign Bed Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="AVAILABLE">AVAILABLE (Ready for Admission)</option>
                  <option value="RESERVED">RESERVED (Hold for Incoming Patient)</option>
                  <option value="MAINTENANCE">MAINTENANCE (Cleaning, Sanitization, Repair)</option>
                </select>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600 border border-slate-200">
                Current status: <strong>{editingBed.status}</strong>. Changing to MAINTENANCE or RESERVED temporarily locks this bed from being allocated in routine admissions.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBed(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={handleUpdateBedStatus}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 shadow-sm disabled:opacity-50"
              >
                {updating ? 'Updating...' : 'Save Bed Status'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
