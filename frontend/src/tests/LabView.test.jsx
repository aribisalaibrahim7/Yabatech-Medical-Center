import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import LabView from '../pages/LabView';
import { AuthProvider } from '../context/AuthContext';

const mockLabTests = [
  {
    _id: 'lab-1',
    labRequestNumber: 'LAB-2026-00001',
    patient: { _id: 'p1', fullName: 'Oluwaseun Adeyemi', patientId: 'HOSP-2026-00001', bloodGroup: 'O+' },
    requestedBy: { _id: 'u1', fullName: 'Dr. Chinedu Okafor', role: 'DOCTOR', department: 'Diagnostics' },
    testType: 'Full Blood Count (FBC)',
    priority: 'URGENT',
    status: 'COMPLETED',
    resultSummary: 'WBC: 18.2 x10^9/L (HIGH)',
    resultNotes: 'Consistent with bacterial infection',
  },
  {
    _id: 'lab-2',
    labRequestNumber: 'LAB-2026-00002',
    patient: { _id: 'p2', fullName: 'Ibrahim Musa', patientId: 'HOSP-2026-00002', bloodGroup: 'A+' },
    requestedBy: { _id: 'u2', fullName: 'Dr. Kemi Balogun', role: 'DOCTOR', department: 'Surgery' },
    testType: 'Liver Function Test (LFT)',
    priority: 'ROUTINE',
    status: 'PENDING',
    resultSummary: '',
  },
];

describe('LabView Component', () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = vi.fn().mockImplementation((url) => {
      if (url.includes('/api/auth/me')) {
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ success: true, data: { role: 'LAB_STAFF' } }) });
      }
      if (url.includes('/api/lab/tests')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, data: mockLabTests }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, data: [] }) });
    });
  });

  it('renders pathology lab test orders from backend API', async () => {
    const mockUser = { id: 'u3', fullName: 'Lab Technician', role: 'LAB_STAFF', department: 'Pathology & Lab' };
    localStorage.setItem('ehr_user', JSON.stringify(mockUser));
    localStorage.setItem('ehr_token', 'valid_test_token');

    render(
      <AuthProvider>
        <LabView />
      </AuthProvider>
    );

    // Wait for startup /api/auth/me validation to complete, then the page renders
    expect(await screen.findByText(/Pathology & Diagnostics Lab/i)).toBeDefined();

    await waitFor(() => {
      expect(screen.getByText('LAB-2026-00001')).toBeDefined();
      expect(screen.getByText('LAB-2026-00002')).toBeDefined();
      expect(screen.getByText('Full Blood Count (FBC)')).toBeDefined();
      expect(screen.getByText('Liver Function Test (LFT)')).toBeDefined();
    });
  });

  it('shows "Record Results" action for LAB_STAFF role on pending lab orders', async () => {
    const mockUser = { id: 'u3', fullName: 'Lab Technician', role: 'LAB_STAFF', department: 'Pathology & Lab' };
    localStorage.setItem('ehr_user', JSON.stringify(mockUser));
    localStorage.setItem('ehr_token', 'valid_test_token');

    render(
      <AuthProvider>
        <LabView />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Record Results')).toBeDefined();
    });
  });
});
