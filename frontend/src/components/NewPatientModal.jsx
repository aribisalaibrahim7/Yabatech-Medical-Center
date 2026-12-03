import React, { useState } from 'react';
import { UserPlus, X } from 'lucide-react';

export default function NewPatientModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    fullName: '',
    dob: '',
    gender: 'Male',
    phone: '',
    email: '',
    address: '',
    emergencyName: '',
    emergencyRel: '',
    emergencyPhone: '',
    bloodGroup: 'O+',
    genotype: 'AA',
    allergies: '',
    existingConditions: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/patients/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('ehr_token')}`,
        },
        body: JSON.stringify({
          fullName: formData.fullName,
          dob: formData.dob,
          gender: formData.gender,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          emergencyContact: {
            name: formData.emergencyName,
            relationship: formData.emergencyRel,
            phone: formData.emergencyPhone,
          },
          bloodGroup: formData.bloodGroup,
          genotype: formData.genotype,
          allergies: formData.allergies ? formData.allergies.split(',').map((s) => s.trim()) : [],
          existingConditions: formData.existingConditions
            ? formData.existingConditions.split(',').map((s) => s.trim())
            : [],
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Registration failed');
      }

      if (onSuccess) onSuccess(data.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Patient Registration Intake</h3>
              <p className="text-xs text-slate-500">Generates deterministic ID (HOSP-YYYY-XXXXX) & cryptographic QR</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name *</label>
              <input
                type="text"
                name="fullName"
                required
                placeholder="e.g. Oluwaseun Adeyemi"
                value={formData.fullName}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
              <input
                type="date"
                name="dob"
                required
                value={formData.dob}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group *</label>
              <select
                name="bloodGroup"
                value={formData.bloodGroup}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500 font-bold text-rose-700"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Genotype *</label>
              <select
                name="genotype"
                value={formData.genotype}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500 font-bold text-amber-700"
              >
                {['AA', 'AS', 'SS', 'AC', 'SC'].map((gt) => (
                  <option key={gt} value={gt}>{gt}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Phone Number *</label>
              <input
                type="tel"
                name="phone"
                required
                placeholder="+234-803-000-0000"
                value={formData.phone}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                name="email"
                placeholder="patient@yabatech.edu.ng"
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Address</label>
            <input
              type="text"
              name="address"
              placeholder="e.g. No. 14 Herbert Macaulay Way, Yaba, Lagos"
              value={formData.address}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Emergency Contact</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                name="emergencyName"
                placeholder="Contact Name"
                value={formData.emergencyName}
                onChange={handleChange}
                className="rounded-lg border border-slate-300 p-2 text-xs bg-white"
              />
              <input
                type="text"
                name="emergencyRel"
                placeholder="Relationship (e.g. Spouse, Parent)"
                value={formData.emergencyRel}
                onChange={handleChange}
                className="rounded-lg border border-slate-300 p-2 text-xs bg-white"
              />
              <input
                type="tel"
                name="emergencyPhone"
                placeholder="Contact Phone"
                value={formData.emergencyPhone}
                onChange={handleChange}
                className="rounded-lg border border-slate-300 p-2 text-xs bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Known Drug / Food Allergies (Comma separated)
            </label>
            <input
              type="text"
              name="allergies"
              placeholder="e.g. Penicillin, Sulfa, Peanuts"
              value={formData.allergies}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Existing Medical Conditions (Comma separated)
            </label>
            <input
              type="text"
              name="existingConditions"
              placeholder="e.g. Hypertension, Type 2 Diabetes, Asthma"
              value={formData.existingConditions}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 shadow-sm disabled:opacity-50"
            >
              {loading ? 'Registering & Generating Card...' : 'Register Patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
