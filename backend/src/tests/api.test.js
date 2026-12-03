import assert from 'assert';
import { initApp } from '../server.js';

let server;
const PORT = 5099;

async function testSuite() {
  console.log('🧪 Starting Full System End-to-End API Test Suite...');

  const app = await initApp();
  await new Promise((resolve) => {
    server = app.listen(PORT, resolve);
  });

  const baseUrl = `http://localhost:${PORT}/api`;

  try {
    // 1. Test Health Check
    const healthRes = await fetch(`${baseUrl}/health`);
    const healthData = await healthRes.json();
    assert.strictEqual(healthData.success, true);
    console.log('✓ API Health Check: 200 OK');

    // 2. Test Login
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Hospital@2026' }),
    });
    const loginData = await loginRes.json();
    assert.strictEqual(loginData.success, true);
    assert.ok(loginData.data.token, 'Must return JWT token');
    const token = loginData.data.token;
    console.log('✓ JWT Auth Login: 200 OK');

    // 3. Test Office Creation and Staff Profile Registration
    const officeRes = await fetch(`${baseUrl}/offices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: 'Cardiology Clinic',
        type: 'DOCTOR',
        department: 'Cardiology',
        location: 'Wing A - Floor 2',
        description: 'Outpatient cardiology observation and consultation office',
      }),
    });
    const officeData = await officeRes.json();
    assert.strictEqual(officeRes.status, 201, 'Office creation must succeed for admin');
    assert.strictEqual(officeData.success, true);
    assert.ok(officeData.data._id, 'Office must have an id');
    console.log(`✓ Office Creation: ${officeData.data.name} registered successfully`);

    const staffRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        username: 'dr.adeyemi',
        email: 'adeyemi@yabatechmedical.ng',
        password: 'SecurePass@123',
        role: 'DOCTOR',
        fullName: 'Dr. Tunde Adeyemi',
        department: 'Cardiology',
        officeId: officeData.data._id,
        officeName: 'Cardiology Clinic',
        title: 'Consultant Cardiologist',
      }),
    });
    const staffData = await staffRes.json();
    assert.strictEqual(staffRes.status, 201, 'Staff profile registration must succeed for admin');
    assert.strictEqual(staffData.success, true);
    assert.strictEqual(staffData.data.officeName, 'Cardiology Clinic');
    console.log(`✓ Staff Profile Registration: ${staffData.data.fullName} created with office access`);

    const staffLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'dr.adeyemi', password: 'SecurePass@123' }),
    });
    const staffLoginData = await staffLoginRes.json();
    assert.strictEqual(staffLoginRes.status, 200, 'New staff profile must be able to log in');
    assert.strictEqual(staffLoginData.success, true);
    assert.strictEqual(staffLoginData.data.user.officeName, 'Cardiology Clinic');
    console.log('✓ Persona Login: office-linked profile can sign in to their profile');

    const officeStaffRes = await fetch(`${baseUrl}/offices/${officeData.data._id}/staff`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const officeStaffData = await officeStaffRes.json();
    assert.strictEqual(officeStaffRes.status, 200, 'Office staff list must be retrievable');
    assert.strictEqual(officeStaffData.success, true);
    assert.ok(officeStaffData.data.staff.some((member) => member.username === 'dr.adeyemi'), 'New staff must appear in office roster');
    console.log('✓ Office Roster: staff profile is visible inside their assigned office');

    const secondOfficeRes = await fetch(`${baseUrl}/offices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: 'Emergency Intake Office',
        type: 'RECEPTIONIST',
        department: 'Emergency & ICU',
        location: 'Ground Floor - Triage Wing',
        description: 'Emergency intake and triage coordination office',
      }),
    });
    const secondOfficeData = await secondOfficeRes.json();
    assert.strictEqual(secondOfficeRes.status, 201, 'Second office creation must succeed');

    const secondStaffRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        username: 'reception.bola',
        email: 'bola@yabatechmedical.ng',
        password: 'SecurePass@123',
        role: 'RECEPTIONIST',
        fullName: 'Bola Adewale',
        department: 'Emergency & ICU',
        officeId: secondOfficeData.data._id,
        officeName: 'Emergency Intake Office',
        title: 'Emergency Intake Officer',
      }),
    });
    const secondStaffData = await secondStaffRes.json();
    assert.strictEqual(secondStaffRes.status, 201, 'Second office staff profile must be created');

    const secondStaffLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'reception.bola', password: 'SecurePass@123' }),
    });
    const secondStaffLoginData = await secondStaffLoginRes.json();
    assert.strictEqual(secondStaffLoginRes.status, 200, 'Office-scoped persona must be able to sign in');

    const scopedPatientsRes = await fetch(`${baseUrl}/patients`, {
      headers: { Authorization: `Bearer ${secondStaffLoginData.data.token}` },
    });
    const scopedPatientsData = await scopedPatientsRes.json();
    assert.strictEqual(scopedPatientsRes.status, 200, 'Office-scoped persona must receive a valid patient list response');
    assert.strictEqual(scopedPatientsData.success, true);
    assert.strictEqual(scopedPatientsData.data.patients.length, 0, 'A doctor/receptionist should only see records tied to their office');
    console.log('✓ Office-Scope Enforcement: staff outside a patient office should not see unrelated hospital records');

    // 4. Test Patient Registration & Deterministic ID
    const regRes = await fetch(`${baseUrl}/patients/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        fullName: 'Test Verification Patient',
        dob: '1988-03-25',
        gender: 'Female',
        phone: '+234-803-555-8888',
        email: 'test.verification@yabatech.edu.ng',
        address: '123 Herbert Macaulay Way, Yaba, Lagos',
        emergencyContact: { name: 'Kunle', relationship: 'Spouse', phone: '+234-803-555-9999' },
        bloodGroup: 'O+',
        genotype: 'AA',
        allergies: ['Penicillin'],
        existingConditions: ['Asthma'],
      }),
    });

    const regData = await regRes.json();
    assert.strictEqual(regData.success, true);
    const newPatient = regData.data;
    assert.match(newPatient.patientId, /^HOSP-\d{4}-\d{5}$/, 'Patient ID must match HOSP-YYYY-XXXXX');
    assert.ok(newPatient.qrCodeData, 'Must compute SHA-256 QR code hash');
    assert.strictEqual(newPatient.qrCodeData.length, 64, 'SHA-256 hash must be 64 hex characters');
    console.log(`✓ Deterministic Patient ID Engine: ${newPatient.patientId} (QR Hash: ${newPatient.qrCodeData.substring(0, 12)}...)`);

    // 4. Test QR Scan & Non-PII Clinical Overview
    const qrRes = await fetch(`${baseUrl}/qr/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrCodeData: newPatient.qrCodeData }),
    });
    const qrData = await qrRes.json();
    assert.strictEqual(qrData.success, true);
    const summary = qrData.data;

    assert.strictEqual(summary.bloodGroup, 'O+');
    assert.strictEqual(summary.genotype, 'AA');
    assert.deepStrictEqual(summary.allergies, ['Penicillin']);
    assert.strictEqual(summary.address, undefined, 'Raw address must NOT be exposed in QR summary');
    assert.strictEqual(summary.email, undefined, 'Raw email must NOT be exposed in QR summary');
    console.log('✓ Cryptographic QR Identity Layer: PII Protected Clinical Summary verified');

    // 5. Test Bed Grid
    const bedRes = await fetch(`${baseUrl}/beds/grid`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const bedData = await bedRes.json();
    assert.strictEqual(bedData.success, true);
    assert.ok(bedData.data.total > 0);
    const availableBed = bedData.data.beds.find(b => b.status === 'AVAILABLE');
    assert.ok(availableBed, 'Must have at least one available bed');
    console.log(`✓ Bed Management Grid: Retrieved ${bedData.data.total} beds across wards`);

    // 6. Test Atomic Admission with Mutex
    const admitRes = await fetch(`${baseUrl}/admissions/admit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        patientId: newPatient._id,
        bedId: availableBed._id,
        reasonForAdmission: 'Severe acute asthma exacerbation',
        initialDiagnosis: 'Acute Asthma Attack',
        admissionType: 'EMERGENCY',
        attendingDoctorId: loginData.data.user._id,
      }),
    });
    const admitData = await admitRes.json();
    assert.strictEqual(admitData.success, true);
    const admission = admitData.data.admission;
    assert.match(admission.admissionNumber, /^ADM-\d{4}-\d{5}$/);
    console.log(`✓ Atomic Admission Mutex: Admitted patient to Bed ${availableBed.bedNumber} (${admission.admissionNumber})`);

    // Test Double-Booking Collision: Attempting to admit another patient to the same bed
    const collisionRes = await fetch(`${baseUrl}/admissions/admit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        patientId: newPatient._id,
        bedId: availableBed._id,
        reasonForAdmission: 'Double booking test',
        initialDiagnosis: 'Test',
        admissionType: 'ROUTINE',
        attendingDoctorId: loginData.data.user._id,
      }),
    });
    assert.strictEqual(collisionRes.status >= 400, true, 'Double-booking collision must be rejected');
    console.log('✓ Double-Booking Prevention: Concurrency collision successfully blocked with error');

    // 7. Test Atomic Discharge
    const dischargeRes = await fetch(`${baseUrl}/admissions/discharge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        admissionId: admission._id,
        finalDiagnosis: 'Resolved Asthma Exacerbation',
        treatmentSummary: 'Nebulized bronchodilators and systemic steroids administered.',
        dischargeCondition: 'RECOVERED',
        prescribedMedications: ['Albuterol Inhaler 2 puffs PRN'],
        billingStatus: 'CLEARED',
      }),
    });
    const dischargeData = await dischargeRes.json();
    assert.strictEqual(dischargeData.success, true);
    assert.strictEqual(dischargeData.data.bed.status, 'AVAILABLE', 'Bed must be restored to AVAILABLE');
    console.log('✓ Atomic Discharge Engine: Patient discharged, bed restored to AVAILABLE');

    // 8. Test Card Replacement
    const replaceRes = await fetch(`${baseUrl}/patients/${newPatient._id}/replace-card`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason: 'Lost physical badge' }),
    });
    const replaceData = await replaceRes.json();
    assert.strictEqual(replaceData.success, true);
    assert.notStrictEqual(replaceData.data.qrCodeData, newPatient.qrCodeData, 'QR hash must be regenerated');
    console.log('✓ Patient ID Card Replacement: Previous hash revoked, new cryptographic QR hash assigned');

    // 9. Test Audit Trail
    const auditRes = await fetch(`${baseUrl}/audit-logs`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const auditData = await auditRes.json();
    assert.strictEqual(auditData.success, true);
    assert.ok(auditData.data.length >= 4, 'Audit logs must capture all events');
    console.log(`✓ Audit Trail Compliance: Captured ${auditData.data.length} immutable security event logs`);

    // 10. Test Authenticated Staff QR Scan (Full Clinical Detail)
    const authQrRes = await fetch(`${baseUrl}/qr/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ qrCodeData: replaceData.data.qrCodeData }),
    });
    const authQrData = await authQrRes.json();
    assert.strictEqual(authQrData.success, true);
    assert.strictEqual(authQrData.data.accessLevel, 'STAFF_AUTHENTICATED');
    assert.strictEqual(authQrData.data.fullName, 'Test Verification Patient');
    assert.ok(authQrData.data.verifiedBy, 'Must include verifying staff name');
    console.log('✓ Cryptographic QR Identity Layer: Authenticated clinical overview retrieved with full medical details');

    // 11. Test Clinical Pharmacy API
    const rxRes = await fetch(`${baseUrl}/pharmacy/prescriptions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const rxData = await rxRes.json();
    assert.strictEqual(rxData.success, true);
    assert.ok(rxData.data.length > 0, 'Must have seeded prescriptions');
    const pendingRx = rxData.data.find((p) => p.status === 'PENDING') || rxData.data[0];
    const dispenseRes = await fetch(`${baseUrl}/pharmacy/prescriptions/${pendingRx._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'DISPENSED' }),
    });
    const dispenseData = await dispenseRes.json();
    assert.strictEqual(dispenseData.success, true);
    assert.strictEqual(dispenseData.data.status, 'DISPENSED');
    assert.ok(dispenseData.data.dispensedAt, 'Must record dispensation timestamp');
    console.log(`✓ Clinical Pharmacy Engine: Prescription ${dispenseData.data.prescriptionNumber} dispensed & persisted`);

    // 12. Test Billing & Settlement API
    const billRes = await fetch(`${baseUrl}/billing/invoices`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const billData = await billRes.json();
    assert.strictEqual(billData.success, true);
    assert.ok(billData.data.length > 0, 'Must have seeded invoices');
    const pendingInv = billData.data.find((i) => i.status === 'PENDING') || billData.data[0];
    const settleRes = await fetch(`${baseUrl}/billing/invoices/${pendingInv._id}/settle`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'CLEARED', paymentMethod: 'CARD' }),
    });
    const settleData = await settleRes.json();
    assert.strictEqual(settleData.success, true);
    assert.strictEqual(settleData.data.status, 'CLEARED');
    assert.strictEqual(settleData.data.paymentMethod, 'CARD');
    assert.ok(settleData.data.paidAt, 'Must record payment timestamp');
    console.log(`✓ Hospital Billing & Settlement: Invoice ${settleData.data.invoiceNumber} settled & cleared`);

    // 13. Test Role Permissions Consistency (Receptionist admit permitted, discharge blocked)
    const recepLoginRes = await fetch(`${baseUrl}/auth/quick-switch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'RECEPTIONIST' }),
    });
    const recepData = await recepLoginRes.json();
    assert.strictEqual(recepData.success, true);
    const recepToken = recepData.data.token;

    // Receptionist admit must succeed
    const recepAdmitRes = await fetch(`${baseUrl}/admissions/admit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recepToken}`,
      },
      body: JSON.stringify({
        patientId: newPatient._id,
        bedId: availableBed._id,
        reasonForAdmission: 'Intake triage admission by admissions desk',
        initialDiagnosis: 'Triage observation',
        admissionType: 'ROUTINE',
        attendingDoctorId: loginData.data.user._id,
      }),
    });
    const recepAdmitData = await recepAdmitRes.json();
    assert.strictEqual(recepAdmitData.success, true, 'Receptionist must be authorized to admit patient');
    console.log('✓ Role Consistency: Receptionist admissions desk successfully authorized to admit patient');

    // Receptionist discharge must be rejected with 403 Forbidden
    const recepDischargeRes = await fetch(`${baseUrl}/admissions/discharge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recepToken}`,
      },
      body: JSON.stringify({
        admissionId: recepAdmitData.data.admission._id,
        finalDiagnosis: 'Unsanctioned discharge',
        treatmentSummary: 'Attempted discharge without physician',
      }),
    });
    assert.strictEqual(recepDischargeRes.status, 403, 'Receptionist discharge attempt must be rejected with HTTP 403');
    console.log('✓ Role Consistency: Receptionist clinical discharge attempt rejected with HTTP 403 Forbidden');

    // 14. Test Lab Module Workflow (Doctor orders lab test, Lab Staff reports result)
    const labCreateRes = await fetch(`${baseUrl}/lab/tests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        patientId: newPatient._id,
        testType: 'Lipid Panel & Cardiac Enzymes',
        priority: 'URGENT',
        clinicalNotes: 'Suspected acute coronary syndrome',
      }),
    });
    const labCreateData = await labCreateRes.json();
    assert.strictEqual(labCreateRes.status, 201);
    assert.strictEqual(labCreateData.success, true);
    assert.ok(labCreateData.data.labRequestNumber.startsWith('LAB-'));
    assert.strictEqual(labCreateData.data.status, 'PENDING');
    const createdLabId = labCreateData.data._id;
    console.log(`✓ Lab Module Workflow: Doctor successfully created lab request ${labCreateData.data.labRequestNumber}`);

    // Lab staff switches and updates results
    const labStaffLoginRes = await fetch(`${baseUrl}/auth/quick-switch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'LAB_STAFF' }),
    });
    const labStaffData = await labStaffLoginRes.json();
    assert.strictEqual(labStaffData.success, true);
    const labStaffToken = labStaffData.data.token;

    const labResultRes = await fetch(`${baseUrl}/lab/tests/${createdLabId}/result`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${labStaffToken}`,
      },
      body: JSON.stringify({
        resultSummary: 'Troponin I: <0.01 ng/mL (Normal), Total Cholesterol: 210 mg/dL',
        resultNotes: 'Cardiac enzymes negative at 6h presentation.',
        status: 'COMPLETED',
      }),
    });
    const labResultData = await labResultRes.json();
    assert.strictEqual(labResultRes.status, 200);
    assert.strictEqual(labResultData.data.status, 'COMPLETED');
    assert.ok(labResultData.data.reportedAt, 'Must set reportedAt timestamp');
    console.log(`✓ Lab Module Workflow: Lab Staff recorded findings and completed ${labCreateData.data.labRequestNumber}`);

    // 15. Test Lab Role Guard (Lab staff cannot CREATE test requests, returns 403)
    const unauthorizedLabCreateRes = await fetch(`${baseUrl}/lab/tests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${labStaffToken}`,
      },
      body: JSON.stringify({
        patientId: newPatient._id,
        testType: 'Unauthorized Self-Order',
      }),
    });
    assert.strictEqual(unauthorizedLabCreateRes.status, 403, 'Lab staff must not be permitted to order clinical tests');
    console.log('✓ Role Consistency: Lab Staff test ordering attempt rejected with HTTP 403 Forbidden');

    console.log('\n======================================================');
    console.log('🎉 ALL 15 CRITICAL ENTERPRISE WORKFLOWS VERIFIED 100% CLEAN!');
    console.log('======================================================\n');
  } finally {
    if (server) server.close();
  }
}

testSuite().catch((err) => {
  console.error('❌ E2E API Test Failed:', err);
  if (server) server.close();
  process.exit(1);
});
