import React, { useState } from 'react';
import { useAuth, ROLES } from '../context/AuthContext';
import { ShieldCheck, Lock, User, Key, ArrowRight, AlertCircle } from 'lucide-react';

export default function LoginView() {
  const { login, quickPersonaLogin } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('credentials'); // 'credentials' | 'persona'

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Please provide both username and password.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await login(username, password);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handlePersonaSelect = async (roleId) => {
    try {
      setLoading(true);
      setError('');
      await quickPersonaLogin(roleId);
    } catch (err) {
      setError(err.message || `Failed to log in as ${roleId}.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-slate-100 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-blue-600 shadow-xl shadow-blue-500/20 mb-4 border border-blue-400/30">
          <span className="text-2xl">🏥</span>
        </div>
        <h2 className="text-2xl font-black tracking-tight text-white uppercase">
          Yabatech Medical Center
        </h2>
        <p className="mt-1 text-xs text-slate-400 font-medium">
          Clinical Portal & Cryptographic Health Identifier • Yaba, Lagos, Nigeria
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-slate-900 py-8 px-6 shadow-2xl rounded-2xl border border-slate-800 sm:px-10">
          {/* Mode Tabs */}
          <div className="flex rounded-lg bg-slate-800/80 p-1 mb-6 border border-slate-700/60">
            <button
              type="button"
              onClick={() => { setMode('credentials'); setError(''); }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${
                mode === 'credentials' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Staff Credentials
            </button>
            <button
              type="button"
              onClick={() => { setMode('persona'); setError(''); }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${
                mode === 'persona' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Quick Persona Switch
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'credentials' ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Username
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
                    <User className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter staff username (e.g. admin, nurse.abiola)"
                    className="block w-full pl-9 pr-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
                    <Lock className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="block w-full pl-9 pr-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-lg shadow-md bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition"
                >
                  {loading ? (
                    <span>Authenticating...</span>
                  ) : (
                    <>
                      <span>Secure Staff Sign In</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400 mb-2">
                Select an authorized hospital staff persona to sign in directly via verified JWT credentials:
              </p>
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handlePersonaSelect(r.id)}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-blue-500/50 text-left transition group"
                  >
                    <div>
                      <p className="text-xs font-bold text-white group-hover:text-blue-400 transition">
                        {r.label}
                      </p>
                      <p className="text-[10px] text-slate-400">{r.title} • {r.dept}</p>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800/50">
                      {r.id}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-slate-500 text-xs">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>NDPA & Role-Based Access Control Protected</span>
        </div>
      </div>
    </div>
  );
}
