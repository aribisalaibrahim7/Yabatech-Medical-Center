import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import BillingView from '../pages/BillingView';
import { AuthProvider } from '../context/AuthContext';

describe('BillingView Component', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('ehr_token', 'mock-token');
    localStorage.setItem('ehr_user', JSON.stringify({ role: 'ACCOUNTANT', fullName: 'Billing Officer' }));
    vi.restoreAllMocks();
  });

  it('fetches and displays invoices and financial metrics from backend', async () => {
    global.fetch = vi.fn((url) => {
      if (url.includes('/api/auth/me')) {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ success: true, data: { role: 'ACCOUNTANT' } }) });
      }
      if (url.includes('/api/billing/summary')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              totalInvoices: 4,
              clearedCount: 2,
              pendingCount: 2,
              totalRevenue: 145000,
              pendingRevenue: 280000,
            },
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          data: [
            {
              _id: 'inv1',
              invoiceNumber: 'INV-2026-00001',
              patient: { fullName: 'Oluwaseun Adeyemi' },
              encounterCategory: 'ICU Stay & Telemetry',
              amount: 185000,
              status: 'PENDING',
            },
          ],
        }),
      });
    });

    render(
      <AuthProvider>
        <BillingView />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('INV-2026-00001')).toBeDefined();
      expect(screen.getByText('Oluwaseun Adeyemi')).toBeDefined();
      expect(screen.getByText('Settle Invoice')).toBeDefined();
      expect(screen.getByText('₦ 145,000')).toBeDefined();
      expect(screen.getByText('₦ 280,000')).toBeDefined();
    });
  });
});
