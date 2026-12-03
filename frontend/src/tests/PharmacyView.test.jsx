import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import PharmacyView from '../pages/PharmacyView';
import { AuthProvider } from '../context/AuthContext';

describe('PharmacyView Component', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('ehr_token', 'mock-token');
    localStorage.setItem('ehr_user', JSON.stringify({ role: 'PHARMACIST', fullName: 'Clinical Pharmacist' }));
    vi.restoreAllMocks();
  });

  it('fetches and renders prescriptions from backend API', async () => {
    global.fetch = vi.fn().mockImplementation((url) => {
      if (url.includes('/api/auth/me')) {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ success: true, data: { role: 'PHARMACIST' } }) });
      }
      // prescriptions endpoint
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          data: [
            {
              _id: 'rx1',
              prescriptionNumber: 'RX-2026-00001',
              patient: { fullName: 'Oluwaseun Adeyemi' },
              medicationName: 'Amlodipine 10mg',
              dosage: '10mg',
              frequency: 'Once daily',
              duration: '30 days',
              status: 'PENDING',
            },
          ],
        }),
      });
    });

    render(
      <AuthProvider>
        <PharmacyView />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('RX-2026-00001')).toBeDefined();
      expect(screen.getByText('Oluwaseun Adeyemi')).toBeDefined();
      expect(screen.getByText('Amlodipine 10mg')).toBeDefined();
      expect(screen.getByText('Dispense Rx')).toBeDefined();
    });
  });

  it('triggers dispensing action via PATCH endpoint', async () => {
    const prescriptionsData = [
      {
        _id: 'rx1',
        prescriptionNumber: 'RX-2026-00001',
        patient: { fullName: 'Oluwaseun Adeyemi' },
        medicationName: 'Amlodipine 10mg',
        dosage: '10mg',
        frequency: 'Once daily',
        duration: '30 days',
        status: 'PENDING',
      },
    ];

    global.fetch = vi.fn().mockImplementation((url, opts) => {
      if (url.includes('/api/auth/me')) {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ success: true, data: { role: 'PHARMACIST' } }) });
      }
      if (url.includes('/status') && opts?.method === 'PATCH') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, data: { ...prescriptionsData[0], status: 'DISPENSED' } }),
        });
      }
      // GET prescriptions
      return Promise.resolve({
        ok: true,
        json: async () => ({ success: true, data: prescriptionsData }),
      });
    });

    render(
      <AuthProvider>
        <PharmacyView />
      </AuthProvider>
    );

    const dispenseBtn = await screen.findByText('Dispense Rx');
    fireEvent.click(dispenseBtn);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/pharmacy/prescriptions/rx1/status',
        expect.objectContaining({ method: 'PATCH' })
      );
    });
  });
});
