import React from 'react';
import { useAuth, ROLES } from '../context/AuthContext';
import { QrCode, LogOut, Menu } from 'lucide-react';

export default function Navbar({ onOpenQrScanner, onToggleSidebar }) {
  const { currentUser, switchRole, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur transition-all sm:px-4 lg:px-6">
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden"
            aria-label="Toggle navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-lg font-bold text-white shadow-md shadow-blue-500/20">
              🏥
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 leading-none sm:text-base">
                Yabatech Medical Center
              </h1>
              <span className="hidden text-[11px] text-slate-500 sm:block">
                Yaba, Lagos • Clinical Records & EHR
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 md:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            System Online
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <button
            onClick={onOpenQrScanner}
            className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-2 text-[11px] font-semibold text-blue-700 shadow-sm transition hover:bg-blue-100 sm:px-3.5"
            title="Scan Patient Identity QR Code"
          >
            <QrCode className="h-4 w-4 text-blue-600" />
            <span className="hidden sm:inline">Scan Patient QR</span>
            <span className="sm:hidden">QR</span>
          </button>

          <div className="flex items-center gap-2 border-l border-slate-200 pl-2 sm:pl-3">
            <span className="hidden text-[11px] font-medium text-slate-500 xl:inline">Persona:</span>
            <select
              value={currentUser?.role || 'ADMIN'}
              onChange={(e) => switchRole(e.target.value)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-[11px] font-semibold text-slate-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-2 py-1.5 sm:px-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
              {currentUser?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-[11px] font-bold text-slate-800 leading-tight">{currentUser?.fullName || 'User'}</p>
              <p className="text-[10px] font-medium leading-none text-blue-600">{currentUser?.role}</p>
              {currentUser?.officeName && (
                <p className="mt-0.5 truncate text-[9px] font-medium leading-none text-slate-500">
                  {currentUser.officeName}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center justify-center rounded-lg border border-slate-300 bg-slate-50 p-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            title="Sign Out of EHR"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
