import { initApp } from './src/server.js';

const app = await initApp();
const server = app.listen(5098, async () => {
  try {
    const base = 'http://localhost:5098/api';

    // Login
    const lr = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Hospital@2026' }),
    });
    const ld = await lr.json();
    const token = ld.data.token;
    const doctorId = ld.data.user._id;

    // Register patient
    const pr = await fetch(`${base}/patients/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fullName: 'Debug Patient',
        dob: '1990-01-01',
        gender: 'Male',
        phone: '+1-555-0001',
        address: '1 Test St',
        emergencyContact: { name: 'A', relationship: 'Friend', phone: '+1-555-0002' },
        bloodGroup: 'A+',
        genotype: 'AA',
      }),
    });
    const pd = await pr.json();
    console.log('PATIENT REG:', pd.success, pd.data?._id);
    const patientId = pd.data._id;

    // Get a bed
    const br = await fetch(`${base}/beds/grid`, { headers: { Authorization: `Bearer ${token}` } });
    const bd = await br.json();
    const bed = bd.data.beds.find((b) => b.status === 'AVAILABLE');
    console.log('BED:', bed?._id, bed?.status, bed?.bedNumber);

    console.log('Sending admit with:', { patientId, bedId: bed._id, doctorId });

    // Admit
    const ar = await fetch(`${base}/admissions/admit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        patientId,
        bedId: bed._id,
        reasonForAdmission: 'Test reason',
        initialDiagnosis: 'Test diagnosis',
        admissionType: 'EMERGENCY',
        attendingDoctorId: doctorId,
      }),
    });
    const ad = await ar.json();
    console.log('ADMIT STATUS:', ar.status);
    console.log('ADMIT RESPONSE:', JSON.stringify(ad, null, 2));
  } catch (e) {
    console.error('FATAL:', e.message, e.stack);
  } finally {
    server.close();
    process.exit(0);
  }
});
