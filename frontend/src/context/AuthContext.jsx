import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const AuthContext = createContext();

export const ROLES = [
  { id: 'ADMIN', label: 'Hospital Administrator', title: 'Hospital Admin', dept: 'Hospital Administration' },
  { id: 'DOCTOR', label: 'Attending Physician', title: 'Attending Physician', dept: 'Diagnostics & ICU' },
  { id: 'NURSE', label: 'Staff Nurse', title: 'Staff Nurse', dept: 'Inpatient Ward' },
  { id: 'RECEPTIONIST', label: 'Admissions Officer / Receptionist', title: 'Admissions Officer', dept: 'Front Desk & Admissions' },
  { id: 'PHARMACIST', label: 'Clinical Pharmacist', title: 'Clinical Pharmacist', dept: 'Clinical Pharmacy' },
  { id: 'LAB_STAFF', label: 'Pathology Technician', title: 'Pathology Technician', dept: 'Pathology & Lab' },
  { id: 'ACCOUNTANT', label: 'Billing & Finance Officer', title: 'Finance & Billing', dept: 'Billing & Finance' },
];

function clearStorage() {
  localStorage.removeItem('ehr_user');
  localStorage.removeItem('ehr_token');
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('ehr_user');
      const savedToken = localStorage.getItem('ehr_token');
      if (savedUser && savedToken && savedToken !== 'demo_token') {
        return JSON.parse(savedUser);
      }
    } catch (e) {
      console.error('Failed to parse saved user:', e);
    }
    return null;
  });

  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem('ehr_token');
    return savedToken && savedToken !== 'demo_token' ? savedToken : null;
  });

  const [authError, setAuthError] = useState(null);
  // Tracks whether we've finished the initial token validation check
  const [validating, setValidating] = useState(!!localStorage.getItem('ehr_token'));

  const logoutRef = useRef(null);
  const validatedStoredTokenRef = useRef(false);

  const logout = useCallback(() => {
    clearStorage();
    setCurrentUser(null);
    setToken(null);
  }, []);

  logoutRef.current = logout;

  // On mount: validate any existing token against the server.
  // In in-memory mode the server is wiped on every restart, so previously
  // issued JWTs reference user IDs that no longer exist → 403.
  // We detect this and auto-logout so the user sees the login screen.
  useEffect(() => {
    if (validatedStoredTokenRef.current) return;
    validatedStoredTokenRef.current = true;

    const storedToken = localStorage.getItem('ehr_token');
    if (!storedToken || storedToken === 'demo_token') {
      setValidating(false);
      return;
    }

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          console.warn('Stored session is no longer valid (server may have restarted). Clearing session.');
          logoutRef.current();
        }
      })
      .catch(() => {
        // Network error — leave the token alone; the user will see errors inline.
      })
      .finally(() => {
        setValidating(false);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep localStorage in sync with state
  useEffect(() => {
    if (currentUser && token) {
      localStorage.setItem('ehr_user', JSON.stringify(currentUser));
      localStorage.setItem('ehr_token', token);
    } else {
      clearStorage();
    }
  }, [currentUser, token]);

  const login = async (username, password) => {
    setAuthError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      const errMsg = data.message || 'Login failed';
      setAuthError(errMsg);
      throw new Error(errMsg);
    }

    localStorage.setItem('ehr_user', JSON.stringify(data.data.user));
    localStorage.setItem('ehr_token', data.data.token);
    setToken(data.data.token);
    setCurrentUser(data.data.user);
    return data.data.user;
  };

  const quickPersonaLogin = async (roleId) => {
    setAuthError(null);
    const res = await fetch('/api/auth/quick-switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: roleId }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      const errMsg = data.message || `Failed to switch to ${roleId}`;
      setAuthError(errMsg);
      throw new Error(errMsg);
    }

    localStorage.setItem('ehr_user', JSON.stringify(data.data.user));
    localStorage.setItem('ehr_token', data.data.token);
    setToken(data.data.token);
    setCurrentUser(data.data.user);
    return data.data.user;
  };

  const switchRole = async (roleId) => {
    return quickPersonaLogin(roleId);
  };

  const hasRole = (...allowedRoles) => {
    if (!currentUser) return false;
    if (currentUser.role === 'ADMIN') return true;
    return allowedRoles.includes(currentUser.role);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        token,
        isAuthenticated: !!currentUser && !!token,
        validating,
        authError,
        login,
        quickPersonaLogin,
        logout,
        switchRole,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
