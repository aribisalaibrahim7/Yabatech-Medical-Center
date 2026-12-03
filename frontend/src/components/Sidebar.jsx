import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  BedDouble,
  ClipboardPlus,
  Pill,
  Receipt,
  ShieldAlert,
  UserPlus,
  FlaskConical,
  X
} from 'lucide-react';

export default function Sidebar({ currentTab, setCurrentTab, onOpenNewPatient, isOpen = false, onClose }) {
  const { currentUser, hasRole } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_STAFF', 'ACCOUNTANT'] },
    { id: 'patients', label: 'Patient Directory', icon: Users, roles: ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'] },
    { id: 'beds', label: 'Bed Management Grid', icon: BedDouble, roles: ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'] },
    { id: 'admissions', label: 'Admissions & Discharge', icon: ClipboardPlus, roles: ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'] },
    { id: 'pharmacy', label: 'Clinical Pharmacy', icon: Pill, roles: ['ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST'] },
    { id: 'lab', label: 'Pathology & Lab', icon: FlaskConical, roles: ['ADMIN', 'DOCTOR', 'NURSE', 'LAB_STAFF'] },
    { id: 'billing', label: 'Billing & Settlement', icon: Receipt, roles: ['ADMIN', 'ACCOUNTANT'] },
    { id: 'audit', label: 'Security Audit Logs', icon: ShieldAlert, roles: ['ADMIN'] },
  ];

  const allowedItems = navItems.filter((item) => hasRole(...item.roles));

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[82vw] max-w-[280px] -translate-x-full flex-col justify-between border-r border-slate-800 bg-slate-900 text-slate-300 shadow-2xl transition-transform duration-200 ease-in-out lg:static lg:w-64 lg:translate-x-0 lg:shadow-none ${
        isOpen ? 'translate-x-0' : ''
      }`}
    >
      <div className="p-4 space-y-6">
        <div className="flex items-center justify-between px-2 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Clinical Navigation</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {hasRole('ADMIN', 'RECEPTIONIST') && (
          <button
            onClick={() => {
              onOpenNewPatient();
              onClose?.();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-900/30 transition hover:bg-blue-500"
          >
            <UserPlus className="h-4 w-4" />
            <span>Register New Patient</span>
          </button>
        )}

        <nav className="space-y-1">
          {allowedItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  onClose?.();
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-800 p-4 text-xs">
        <div className="rounded-lg bg-slate-800/80 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Current Role</span>
            <span className="font-bold text-blue-400">{currentUser?.role}</span>
          </div>
          <p className="mt-1 truncate text-xs font-semibold text-white">{currentUser?.fullName}</p>
          <p className="truncate text-[10px] text-slate-400">{currentUser?.department}</p>
          <p className="mt-1 truncate text-[10px] text-blue-300">
            {currentUser?.officeName || 'Office not assigned'}
          </p>
          {currentUser?.officeLocation && (
            <p className="truncate text-[9px] text-slate-400">{currentUser.officeLocation}</p>
          )}
        </div>
      </div>
    </aside>
  );
}
