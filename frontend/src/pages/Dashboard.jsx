import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  BedDouble,
  UserCheck,
  UserMinus,
  Banknote,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Clock,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export default function Dashboard({ onNavigateTab, onOpenQrScanner, onOpenNewPatient }) {
  const { token } = useAuth();
  const [stats, setStats] = useState({
    totalPatients: 0,
    admittedPatients: 0,
    totalBeds: 0,
    availableBeds: 0,
    occupiedBeds: 0,
    occupancyRate: 0,
    admittedToday: 0,
    dischargedToday: 0,
    estimatedRevenue: 0,
  });

  const [charts, setCharts] = useState({
    timeline: [],
    wardOccupancy: [],
  });

  const [loading, setLoading] = useState(true);

  const fetchDashboardData = () => {
    const authToken = token || localStorage.getItem('ehr_token');
    if (!authToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const headers = { Authorization: `Bearer ${authToken}` };

    Promise.all([
      fetch('/api/dashboard/stats', { headers })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.success && data.data) setStats(data.data);
        })
        .catch(console.error),
      fetch('/api/dashboard/charts', { headers })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.success && data.data) setCharts(data.data);
        })
        .catch(console.error),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Clinical Operations Dashboard</h2>
          <p className="text-xs text-slate-500">Real-time hospital census, patient lifecycle & capacity analytics</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenNewPatient}
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition"
          >
            + Register Patient
          </button>
          <button
            onClick={onOpenQrScanner}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
          >
            Scan QR Badge
          </button>
          <button
            onClick={fetchDashboardData}
            title="Refresh Metrics"
            className="rounded-lg border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Patients */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Registered</span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">{stats.totalPatients}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Active health records</p>
        </div>

        {/* Admitted Today */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Admitted Today</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-600">{stats.admittedToday}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Inpatients registered</p>
        </div>

        {/* Discharged Today */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Discharged Today</span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <UserMinus className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-blue-600">{stats.dischargedToday}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Cleared clinical stay</p>
        </div>

        {/* Available Beds */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Available Beds</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <BedDouble className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{stats.availableBeds}</span>
            <span className="text-xs text-slate-400">/ {stats.totalBeds}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">{stats.occupancyRate}% occupancy rate</p>
        </div>

        {/* Settled Revenue */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Revenue Settled</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">
            ₦ {stats.estimatedRevenue?.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Billing cleared</p>
        </div>
      </div>

      {/* Visualizers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart: Daily Admissions vs Discharges */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Patient Flow Trends</h3>
              <p className="text-xs text-slate-500">Daily Inpatient Admissions vs Clinical Discharges</p>
            </div>
            <div className="rounded-lg bg-slate-100 p-1 text-slate-500 text-xs font-semibold">
              Last 7 Days
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  type="monotone"
                  dataKey="admissions"
                  name="Admissions"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="discharges"
                  name="Discharges"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Ward Bed Occupancy Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Ward Bed Occupancy</h3>
              <p className="text-xs text-slate-500">Available vs Occupied Bed Capacity by Department</p>
            </div>
            <button
              onClick={() => onNavigateTab('beds')}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Open Bed Grid →
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.wardOccupancy}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="ward" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="occupied" name="Occupied Beds" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="available" name="Available Beds" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
