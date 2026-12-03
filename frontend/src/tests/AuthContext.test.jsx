import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';

function TestConsumer() {
  const { currentUser, token, isAuthenticated, login, quickPersonaLogin, logout, hasRole } = useAuth();

  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? 'AUTHENTICATED' : 'UNAUTHENTICATED'}</div>
      <div data-testid="user-role">{currentUser?.role || 'NONE'}</div>
      <div data-testid="token">{token || 'NONE'}</div>
      <div data-testid="is-admin">{hasRole('ADMIN') ? 'YES' : 'NO'}</div>
      <div data-testid="is-doctor">{hasRole('DOCTOR') ? 'YES' : 'NO'}</div>

      <button
        data-testid="login-btn"
        onClick={() => login('admin', 'Hospital@2026')}
      >
        Login
      </button>

      <button
        data-testid="persona-doctor-btn"
        onClick={() => quickPersonaLogin('DOCTOR')}
      >
        Persona Doctor
      </button>

      <button
        data-testid="logout-btn"
        onClick={() => logout()}
      >
        Logout
      </button>
    </div>
  );
}

describe('AuthContext Component & State', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    // Default: /api/auth/me returns 200 (valid session) unless overridden per test
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { role: 'ADMIN' } }),
    });
  });

  it('starts unauthenticated when no credentials exist in localStorage', () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status').textContent).toBe('UNAUTHENTICATED');
    expect(screen.getByTestId('user-role').textContent).toBe('NONE');
    expect(screen.getByTestId('token').textContent).toBe('NONE');
  });

  it('handles successful login and stores token', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          token: 'test-jwt-token-123',
          user: {
            _id: 'user1',
            username: 'admin',
            role: 'ADMIN',
            fullName: 'Dr. Adebayo Ogunleye',
          },
        },
      }),
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await act(async () => {
      screen.getByTestId('login-btn').click();
    });

    expect(screen.getByTestId('auth-status').textContent).toBe('AUTHENTICATED');
    expect(screen.getByTestId('user-role').textContent).toBe('ADMIN');
    expect(screen.getByTestId('token').textContent).toBe('test-jwt-token-123');
    expect(screen.getByTestId('is-admin').textContent).toBe('YES');
    expect(localStorage.getItem('ehr_token')).toBe('test-jwt-token-123');
  });

  it('handles quick persona switch for DOCTOR and verifies hasRole', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          token: 'doctor-jwt-token-456',
          user: {
            _id: 'doc1',
            username: 'dr.okafor',
            role: 'DOCTOR',
            fullName: 'Dr. Chinedu Okafor',
          },
        },
      }),
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await act(async () => {
      screen.getByTestId('persona-doctor-btn').click();
    });

    expect(screen.getByTestId('auth-status').textContent).toBe('AUTHENTICATED');
    expect(screen.getByTestId('user-role').textContent).toBe('DOCTOR');
    expect(screen.getByTestId('is-doctor').textContent).toBe('YES');
    expect(screen.getByTestId('is-admin').textContent).toBe('NO');
  });

  it('logout resets state and clears localStorage', async () => {
    localStorage.setItem('ehr_token', 'valid-token');
    localStorage.setItem('ehr_user', JSON.stringify({ role: 'ADMIN', fullName: 'Admin' }));

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    // Wait for the startup /api/auth/me validation to complete before asserting
    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('AUTHENTICATED');
    });

    await act(async () => {
      screen.getByTestId('logout-btn').click();
    });

    expect(screen.getByTestId('auth-status').textContent).toBe('UNAUTHENTICATED');
    expect(localStorage.getItem('ehr_token')).toBeNull();
  });
});
