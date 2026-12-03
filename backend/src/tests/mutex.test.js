import assert from 'assert';
import { connectDB, disconnectDB } from '../config/db.js';
import { Bed } from '../models/index.js';
import { Patient } from '../models/index.js';
import { Admission } from '../models/index.js';
import { User } from '../models/index.js';
import { withTransaction } from '../utils/transactionHelper.js';
import { generateAdmissionNumber } from '../utils/idGenerator.js';

async function runMutexTest() {
  console.log('🧪 Running Zero Double-Booking Mutex Test...');
  await connectDB();

  const doctor = await User.findOne({ role: 'DOCTOR' }) || await User.create({
    username: 'testdoc_' + Date.now(),
    email: 'testdoc_' + Date.now() + '@test.org',
    passwordHash: 'dummy',
    role: 'DOCTOR',
    fullName: 'Dr. Test Mutex',
  });

  const testBed = await Bed.create({
    bedNumber: 'MUTEX-BED-01',
    ward: 'ICU',
    roomNumber: 'ROOM-M',
    status: 'AVAILABLE',
  });

  const patientA = await Patient.create({
    patientId: 'HOSP-2026-99001',
    fullName: 'Patient Alpha',
    dob: new Date('1990-01-01'),
    gender: 'Male',
    phone: '+234-803-000-9001',
    bloodGroup: 'O+',
    genotype: 'AA',
    currentStatus: 'OUTPATIENT',
    cardStatus: 'ACTIVE',
    qrCodeData: 'hash_alpha_' + Date.now(),
  });

  const patientB = await Patient.create({
    patientId: 'HOSP-2026-99002',
    fullName: 'Patient Beta',
    dob: new Date('1992-02-02'),
    gender: 'Female',
    phone: '+234-803-000-9002',
    bloodGroup: 'A+',
    genotype: 'AS',
    currentStatus: 'OUTPATIENT',
    cardStatus: 'ACTIVE',
    qrCodeData: 'hash_beta_' + Date.now(),
  });

  async function attemptAdmission(patient) {
    return withTransaction(async (session) => {
      const bed = await Bed.findOne({ _id: testBed._id }).session(session);
      if (!bed || bed.status !== 'AVAILABLE') {
        const err = new Error('Bed is already occupied or locked (Mutex Locked)');
        err.statusCode = 409;
        throw err;
      }

      const admNum = await generateAdmissionNumber(session);
      const admission = new Admission({
        admissionNumber: admNum,
        patient: patient._id,
        bed: bed._id,
        reasonForAdmission: 'Concurrent test admission',
        initialDiagnosis: 'Test diagnosis',
        admissionType: 'EMERGENCY',
        attendingDoctor: doctor._id,
        status: 'ACTIVE',
      });

      if (session) await admission.save({ session });
      else await admission.save();

      const updatedBed = await Bed.findOneAndUpdate(
        { _id: bed._id, status: 'AVAILABLE' },
        { status: 'OCCUPIED', currentAdmission: admission._id },
        { new: true, session }
      );

      if (!updatedBed) {
        const err = new Error('Mutex Collision: Bed claimed concurrently');
        err.statusCode = 409;
        throw err;
      }

      patient.currentStatus = 'ADMITTED';
      if (session) await patient.save({ session });
      else await patient.save();

      return admission;
    });
  }

  console.log('Firing 2 simultaneous admission attempts to the EXACT same bed...');
  const results = await Promise.allSettled([
    attemptAdmission(patientA),
    attemptAdmission(patientB),
  ]);

  const fulfilled = results.filter(r => r.status === 'fulfilled');
  const rejected = results.filter(r => r.status === 'rejected');

  console.log(`Results: ${fulfilled.length} Succeeded, ${rejected.length} Blocked by Mutex.`);

  assert.strictEqual(fulfilled.length, 1, 'Exactly one admission must succeed');
  assert.strictEqual(rejected.length, 1, 'Exactly one admission must be rejected by the mutex');

  const finalBedState = await Bed.findById(testBed._id);
  assert.strictEqual(finalBedState.status, 'OCCUPIED', 'Bed must end in OCCUPIED state');
  assert.notStrictEqual(finalBedState.currentAdmission, null, 'Bed must have exactly one admission');

  console.log('✅ ZERO DOUBLE-BOOKING MUTEX VERIFIED SUCCESSFULLY!');
  await disconnectDB();
}

runMutexTest().catch(err => {
  console.error('❌ Mutex Test Failed:', err);
  process.exit(1);
});
