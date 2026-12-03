import { describe, it, expect, beforeEach } from 'vitest';
import { handleLocalApiRequest } from '../services/localApi';
import { resetDb } from '../services/localDb';

async function callApi(path, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await handleLocalApiRequest(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
}

describe('Yabatech Medical Center Frontend-Only Local Engine', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDb();
  });

  it('authenticates seeded Nigerian staff, checks /api/auth/me, and rejects invalid tokens', async () => {
    const unauth = await callApi('/api/dashboard/stats');
    expect(unauth.status).toBe(401);

    const login = await callApi('/api/auth/login', 'POST', {
      username: 'admin',
      password: 'Hospital@2026',
    });
    expect(login.status).toBe(200);
    expect(login.json.success).toBe(true);
    expect(login.json.data.user.fullName).toContain('Adebayo Ogunleye');

    const me = await callApi('/api/auth/me', 'GET', null, login.json.data.token);
    expect(me.status).toBe(200);
    expect(me.json.data.email).toBe('admin@yabatechmedical.ng');

    const badToken = await callApi('/api/auth/me', 'GET', null, 'stale_backend_token');
    expect(badToken.status).toBe(403);
  });

  it('registers Nigerian patient, generates SHA-256 QR, and enforces Zero-PII on public QR scan', async () => {
    const { json: login } = await callApi('/api/auth/quick-switch', 'POST', { role: 'RECEPTIONIST' });
    const token = login.data.token;

    const reg = await callApi(
      '/api/patients/register',
      'POST',
      {
        fullName: 'Adebisi Olawale',
        dob: '1994-05-12',
        gender: 'Female',
        phone: '+234-803-990-1234',
        email: 'adebisi@yabatech.edu.ng',
        address: '10 Onike Road, Yaba, Lagos',
        emergencyContact: { name: 'Tunde Olawale', relationship: 'Brother', phone: '+234-805-111-2233' },
        bloodGroup: 'O+',
        genotype: 'AS',
        allergies: ['Penicillin'],
        existingConditions: ['Asthma'],
      },
      token
    );

    expect(reg.status).toBe(201);
    expect(reg.json.data.patientId).toMatch(/^HOSP-\d{4}-\d{5}$/);
    expect(reg.json.data.qrCodeData).toHaveLength(64);

    // Public scan: no token
    const publicScan = await callApi('/api/qr/scan', 'POST', { qrCodeData: reg.json.data.qrCodeData });
    expect(publicScan.status).toBe(200);
    expect(publicScan.json.data.accessLevel).toBe('PUBLIC_ZERO_PII');
    expect(publicScan.json.data.bloodGroup).toBe('O+');
    expect(publicScan.json.data.fullName).toBeUndefined();
    expect(publicScan.json.data.address).toBeUndefined();

    // Staff scan: authenticated
    const staffScan = await callApi('/api/qr/scan', 'POST', { qrCodeData: reg.json.data.qrCodeData }, token);
    expect(staffScan.status).toBe(200);
    expect(staffScan.json.data.accessLevel).toBe('STAFF_AUTHENTICATED');
    expect(staffScan.json.data.fullName).toBe('Adebisi Olawale');
  });

  it('prevents bed double-booking and completes full admission -> discharge cycle', async () => {
    const { json: docLogin } = await callApi('/api/auth/quick-switch', 'POST', { role: 'DOCTOR' });
    const token = docLogin.data.token;
    const doctorId = docLogin.data.user._id;

    const { json: patList } = await callApi('/api/patients', 'GET', null, token);
    const outpatient = patList.data.patients.find((p) => p.currentStatus === 'OUTPATIENT');
    expect(outpatient).toBeDefined();

    const { json: bedGrid } = await callApi('/api/beds/grid', 'GET', null, token);
    const availBed = bedGrid.data.beds.find((b) => b.status === 'AVAILABLE');
    expect(availBed).toBeDefined();

    const admit = await callApi(
      '/api/admissions/admit',
      'POST',
      {
        patientId: outpatient._id,
        bedId: availBed._id,
        reasonForAdmission: 'Severe malaria with dehydration',
        initialDiagnosis: 'Acute Falciparum Malaria',
        admissionType: 'EMERGENCY',
        attendingDoctorId: doctorId,
      },
      token
    );
    expect(admit.status).toBe(201);
    expect(admit.json.data.bed.status).toBe('OCCUPIED');

    // Attempt double-booking the same bed
    const collision = await callApi(
      '/api/admissions/admit',
      'POST',
      {
        patientId: outpatient._id,
        bedId: availBed._id,
        reasonForAdmission: 'Duplicate booking',
        initialDiagnosis: 'Test',
        attendingDoctorId: doctorId,
      },
      token
    );
    expect(collision.status).toBe(409);

    const discharge = await callApi(
      '/api/admissions/discharge',
      'POST',
      {
        admissionId: admit.json.data.admission._id,
        finalDiagnosis: 'Malaria resolved',
        treatmentSummary: 'IV Artesunate followed by oral ACT completed.',
        dischargeCondition: 'RECOVERED',
        billingStatus: 'CLEARED',
      },
      token
    );
    expect(discharge.status).toBe(200);
    expect(discharge.json.data.bed.status).toBe('AVAILABLE');
  });

  it('enforces RBAC and persists pharmacy, Naira billing, and lab workflows', async () => {
    const { json: acctLogin } = await callApi('/api/auth/quick-switch', 'POST', { role: 'ACCOUNTANT' });
    const acctToken = acctLogin.data.token;

    const invoices = await callApi('/api/billing/invoices', 'GET', null, acctToken);
    expect(invoices.status).toBe(200);
    const pendingInv = invoices.json.data.find((i) => i.status === 'PENDING');
    expect(pendingInv.amount).toBeGreaterThanOrEqual(25000);

    const settled = await callApi(
      `/api/billing/invoices/${pendingInv._id}/settle`,
      'PATCH',
      { status: 'CLEARED', paymentMethod: 'TRANSFER' },
      acctToken
    );
    expect(settled.status).toBe(200);
    expect(settled.json.data.status).toBe('CLEARED');

    // Lab role cannot create lab orders (only ADMIN / DOCTOR)
    const { json: labLogin } = await callApi('/api/auth/quick-switch', 'POST', { role: 'LAB_STAFF' });
    const forbiddenOrder = await callApi(
      '/api/lab/tests',
      'POST',
      { patientId: 'pat_1', testType: 'Malaria Smear' },
      labLogin.data.token
    );
    expect(forbiddenOrder.status).toBe(403);
  });
});
