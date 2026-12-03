import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Office } from './models/index.js';
import { Patient } from './models/index.js';
import { Bed } from './models/index.js';
import { Admission } from './models/index.js';
import { Discharge } from './models/index.js';
import { MedicalRecord } from './models/index.js';
import { AuditLog } from './models/index.js';
import { Counter } from './models/index.js';
import { Prescription } from './models/index.js';
import { Invoice } from './models/index.js';
import { LabTest } from './models/index.js';
import { generatePatientId, generateAdmissionNumber, generateQrCodeData } from './utils/idGenerator.js';

export async function runSeed(disconnect = false) {
  console.log('🌱 Starting Yabatech Medical Center Database Seeder (Nigeria)...');
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Office.deleteMany({}),
    Patient.deleteMany({}),
    Bed.deleteMany({}),
    Admission.deleteMany({}),
    Discharge.deleteMany({}),
    MedicalRecord.deleteMany({}),
    AuditLog.deleteMany({}),
    Counter.deleteMany({}),
    Prescription.deleteMany({}),
    Invoice.deleteMany({}),
    LabTest.deleteMany({}),
  ]);

  console.log('Cleared existing database records.');

  const salt = await bcrypt.genSalt(10);
  const defaultPasswordHash = await bcrypt.hash('Hospital@2026', salt);

  const officeDefs = [
    { name: 'Medical Director & Admin Office', type: 'ADMIN', department: 'Hospital Administration', location: 'Ground Floor - Yabatech Admin Wing' },
    { name: 'Cardiology & Medical Outpatient Clinic', type: 'DOCTOR', department: 'Cardiology & Internal Medicine', location: '1st Floor - Clinical Block A' },
    { name: 'Surgery Consultation Office', type: 'DOCTOR', department: 'General Surgery', location: '2nd Floor - Surgical Wing' },
    { name: 'ICU & Ward Nursing Station', type: 'NURSE', department: 'Intensive Care Unit', location: '2nd Floor - ICU Ward' },
    { name: 'Front Desk & Admissions Unit', type: 'RECEPTIONIST', department: 'Front Desk & Admissions', location: 'Main Entrance - Yaba Campus Gate' },
    { name: 'Central Dispensary Pharmacy', type: 'PHARMACIST', department: 'Clinical Pharmacy', location: 'Ground Floor - Pharmacy Block' },
    { name: 'Pathology & Diagnostics Lab', type: 'LAB_STAFF', department: 'Pathology & Lab', location: 'Ground Floor - Laboratory Wing' },
    { name: 'Billing & NHIA Desk', type: 'ACCOUNTANT', department: 'Billing & Finance', location: 'Ground Floor - Finance & Bursary Block' },
  ];

  const createdOffices = await Office.create(officeDefs);

  const officeMap = Object.fromEntries(createdOffices.map((office) => [office.name, office]));

  const usersData = [
    { username: 'admin', email: 'admin@yabatechmedical.ng', role: 'ADMIN', fullName: 'Dr. Adebayo Ogunleye (CMD)', department: 'Hospital Administration', officeName: 'Medical Director & Admin Office' },
    { username: 'dr.adesina', email: 'adesina@yabatechmedical.ng', role: 'DOCTOR', fullName: 'Dr. Olumide Adesina, MBBS', department: 'Cardiology & Internal Medicine', officeName: 'Cardiology & Medical Outpatient Clinic' },
    { username: 'dr.okafor', email: 'okafor@yabatechmedical.ng', role: 'DOCTOR', fullName: 'Dr. Chinedu Okafor, FWACP', department: 'Diagnostics & ICU', officeName: 'ICU & Ward Nursing Station' },
    { username: 'dr.balogun', email: 'balogun@yabatechmedical.ng', role: 'DOCTOR', fullName: 'Dr. Kemi Balogun, FWACS', department: 'General Surgery', officeName: 'Surgery Consultation Office' },
    { username: 'nurse.abiola', email: 'abiola@yabatechmedical.ng', role: 'NURSE', fullName: 'Matron Abiola Lawal, RN', department: 'Inpatient Ward', officeName: 'ICU & Ward Nursing Station' },
    { username: 'nurse.zainab', email: 'zainab@yabatechmedical.ng', role: 'NURSE', fullName: 'Nurse Zainab Danjuma, RN', department: 'Emergency & ICU', officeName: 'ICU & Ward Nursing Station' },
    { username: 'receptionist', email: 'reception@yabatechmedical.ng', role: 'RECEPTIONIST', fullName: 'Toluwani Adeyemi', department: 'Front Desk & Admissions', officeName: 'Front Desk & Admissions Unit' },
    { username: 'pharmacist', email: 'pharmacy@yabatechmedical.ng', role: 'PHARMACIST', fullName: 'Pharm. Emeka Nwosu, B.Pharm', department: 'Clinical Pharmacy', officeName: 'Central Dispensary Pharmacy' },
    { username: 'labstaff', email: 'lab@yabatechmedical.ng', role: 'LAB_STAFF', fullName: 'Kunle Ajayi, AMLSCN', department: 'Pathology & Lab', officeName: 'Pathology & Diagnostics Lab' },
    { username: 'accountant', email: 'billing@yabatechmedical.ng', role: 'ACCOUNTANT', fullName: 'Folake Williams, ACA', department: 'Billing & Finance', officeName: 'Billing & NHIA Desk' },
  ];

  const createdUsers = await User.create(
    usersData.map((u) => ({
      ...u,
      passwordHash: defaultPasswordHash,
      officeId: officeMap[u.officeName]?._id || null,
      officeName: u.officeName || '',
      officeLocation: officeMap[u.officeName]?.location || '',
      isActive: true,
    }))
  );
  console.log(`Seeded ${createdUsers.length} Yabatech Medical Center staff accounts across roles.`);

  const doctorAdesina = createdUsers.find(u => u.username === 'dr.adesina');
  const doctorOkafor = createdUsers.find(u => u.username === 'dr.okafor');
  const doctorBalogun = createdUsers.find(u => u.username === 'dr.balogun');
  const nurseAbiola = createdUsers.find(u => u.username === 'nurse.abiola');
  const pharmacistUser = createdUsers.find(u => u.username === 'pharmacist');
  const accountantUser = createdUsers.find(u => u.username === 'accountant');
  const labStaffUser = createdUsers.find(u => u.username === 'labstaff');

  const wardsConfig = [
    { ward: 'ICU', rooms: ['101', '102'], bedsPerRoom: 2 },
    { ward: 'Pediatric', rooms: ['201', '202'], bedsPerRoom: 3 },
    { ward: 'Male Surgical', rooms: ['301', '302'], bedsPerRoom: 4 },
    { ward: 'Female Medical', rooms: ['401', '402'], bedsPerRoom: 4 },
    { ward: 'Emergency', rooms: ['ER-1', 'ER-2'], bedsPerRoom: 3 },
  ];

  const bedDocs = [];
  wardsConfig.forEach(w => {
    w.rooms.forEach(room => {
      for (let b = 1; b <= w.bedsPerRoom; b++) {
        bedDocs.push({
          bedNumber: `B-${room}-${b}`,
          ward: w.ward,
          roomNumber: room,
          status: 'AVAILABLE',
          currentAdmission: null,
        });
      }
    });
  });

  const createdBeds = await Bed.create(bedDocs);
  console.log(`Seeded ${createdBeds.length} hospital beds across ${wardsConfig.length} wards.`);

  const patientsSeedData = [
    {
      fullName: 'Oluwaseun Adeyemi',
      dob: new Date('1982-04-14'),
      gender: 'Male',
      phone: '+234-803-412-8890',
      email: 'oluwaseun.adeyemi@gmail.com',
      address: '14 Herbert Macaulay Way, Yaba, Lagos',
      bloodGroup: 'O+',
      genotype: 'AA',
      allergies: ['Penicillin', 'Sulfa Drugs'],
      existingConditions: ['Hypertension', 'Mild Asthma'],
      photoUrl: '',
      emergencyContact: { name: 'Yetunde Adeyemi', relationship: 'Spouse', phone: '+234-805-231-9044' },
    },
    {
      fullName: 'Chidinma Eze',
      dob: new Date('1993-08-22'),
      gender: 'Female',
      phone: '+234-802-774-1123',
      email: 'chidinma.eze@yahoo.com',
      address: '28 Bode Thomas Street, Surulere, Lagos',
      bloodGroup: 'A+',
      genotype: 'AS',
      allergies: ['Aspirin', 'Chloroquine'],
      existingConditions: ['Type 1 Diabetes'],
      photoUrl: '',
      emergencyContact: { name: 'Nnamdi Eze', relationship: 'Brother', phone: '+234-809-332-4410' },
    },
    {
      fullName: 'Ibrahim Musa',
      dob: new Date('1970-11-03'),
      gender: 'Male',
      phone: '+234-812-650-3321',
      email: 'ibrahim.musa@gmail.com',
      address: '9 Obafemi Awolowo Way, Ikeja, Lagos',
      bloodGroup: 'B+',
      genotype: 'AA',
      allergies: ['Latex'],
      existingConditions: ['Coronary Artery Disease', 'Hyperlipidemia'],
      photoUrl: '',
      emergencyContact: { name: 'Amina Musa', relationship: 'Daughter', phone: '+234-816-440-1982' },
    },
    {
      fullName: 'Funmilayo Bakare',
      dob: new Date('1996-02-17'),
      gender: 'Female',
      phone: '+234-701-889-5540',
      email: 'funmi.bakare@yabatech.edu.ng',
      address: '5 Commercial Avenue, Sabo, Yaba, Lagos',
      bloodGroup: 'AB-',
      genotype: 'AA',
      allergies: [],
      existingConditions: [],
      photoUrl: '',
      emergencyContact: { name: 'Bamidele Bakare', relationship: 'Mother', phone: '+234-803-991-2205' },
    },
    {
      fullName: 'Tobiloba Coker',
      dob: new Date('2016-06-10'),
      gender: 'Male',
      phone: '+234-818-223-7761',
      email: 'coker.family@gmail.com',
      address: '12 Diya Street, Gbagada, Lagos',
      bloodGroup: 'O-',
      genotype: 'AS',
      allergies: ['Groundnuts'],
      existingConditions: ['Childhood Asthma'],
      photoUrl: '',
      emergencyContact: { name: 'Femi Coker', relationship: 'Father', phone: '+234-802-119-6630' },
    },
  ];

  const createdPatients = [];
  const patientOfficeKeys = [
    'Cardiology & Medical Outpatient Clinic',
    'ICU & Ward Nursing Station',
    'Front Desk & Admissions Unit',
  ];

  for (const p of patientsSeedData) {
    const patientId = await generatePatientId();
    const qrCodeData = generateQrCodeData(patientId);
    const assignedOffice = officeMap[patientOfficeKeys[createdPatients.length % patientOfficeKeys.length]];
    const patDoc = await Patient.create({
      ...p,
      patientId,
      qrCodeData,
      currentStatus: 'OUTPATIENT',
      cardStatus: 'ACTIVE',
      officeId: assignedOffice?._id || null,
      officeName: assignedOffice?.name || '',
      officeLocation: assignedOffice?.location || '',
    });
    createdPatients.push(patDoc);
  }
  console.log(`Seeded ${createdPatients.length} Nigerian patient records with deterministic IDs and QR hashes.`);

  const oluwaseun = createdPatients[0];
  const ibrahim = createdPatients[2];

  const icuBed = createdBeds.find(b => b.ward === 'ICU');
  const surgicalBed = createdBeds.find(b => b.ward === 'Male Surgical');

  const adm1Num = await generateAdmissionNumber();
  const adm1 = await Admission.create({
    admissionNumber: adm1Num,
    patient: oluwaseun._id,
    bed: icuBed._id,
    admissionDate: new Date(Date.now() - 36 * 60 * 60 * 1000),
    reasonForAdmission: 'Severe acute hypertensive crisis with chest tightness',
    initialDiagnosis: 'Hypertensive Emergency & Rule-Out Myocardial Infarction',
    admissionType: 'EMERGENCY',
    attendingDoctor: doctorOkafor._id,
    attendingNurse: nurseAbiola._id,
    status: 'ACTIVE',
  });

  icuBed.status = 'OCCUPIED';
  icuBed.currentAdmission = adm1._id;
  await icuBed.save();
  oluwaseun.currentStatus = 'ADMITTED';
  await oluwaseun.save();

  const adm2Num = await generateAdmissionNumber();
  const adm2 = await Admission.create({
    admissionNumber: adm2Num,
    patient: ibrahim._id,
    bed: surgicalBed._id,
    admissionDate: new Date(Date.now() - 18 * 60 * 60 * 1000),
    reasonForAdmission: 'Post-operative monitoring following inguinal hernia repair',
    initialDiagnosis: 'Inguinal Hernia - Post-Op Day 1',
    admissionType: 'SURGERY',
    attendingDoctor: doctorBalogun._id,
    attendingNurse: nurseAbiola._id,
    status: 'ACTIVE',
  });

  surgicalBed.status = 'OCCUPIED';
  surgicalBed.currentAdmission = adm2._id;
  await surgicalBed.save();
  ibrahim.currentStatus = 'ADMITTED';
  await ibrahim.save();

  console.log('Seeded active admissions for Oluwaseun Adeyemi and Ibrahim Musa.');

  const chidinma = createdPatients[1];
  const pedBed = createdBeds.find(b => b.ward === 'Pediatric');
  const pastAdmNum = await generateAdmissionNumber();
  const pastAdm = await Admission.create({
    admissionNumber: pastAdmNum,
    patient: chidinma._id,
    bed: pedBed._id,
    admissionDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    reasonForAdmission: 'Diabetic Ketoacidosis management',
    initialDiagnosis: 'Moderate DKA secondary to acute febrile illness',
    admissionType: 'EMERGENCY',
    attendingDoctor: doctorAdesina._id,
    attendingNurse: nurseAbiola._id,
    status: 'DISCHARGED',
  });

  await Discharge.create({
    admission: pastAdm._id,
    patient: chidinma._id,
    dischargeDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    finalDiagnosis: 'Resolved DKA, Glycemic control stabilized',
    treatmentSummary: 'IV insulin protocol followed by resumption of subcutaneous basal-bolus regimen.',
    dischargeCondition: 'RECOVERED',
    dischargingDoctor: doctorAdesina._id,
    prescribedMedications: ['Insulin Glargine 20 units nightly', 'Insulin Lispro 4 units before meals'],
    billingStatus: 'CLEARED',
  });

  console.log('Seeded completed historical discharge for Chidinma Eze.');

  await MedicalRecord.create([
    {
      patient: oluwaseun._id,
      doctor: doctorOkafor._id,
      visitDate: new Date(Date.now() - 35 * 60 * 60 * 1000),
      reasonForVisit: 'ICU Morning Rounds & Cardiorespiratory Assessment',
      vitalSigns: { temperature: 37.1, bloodPressure: '148/92', pulseRate: 84, respiratoryRate: 18, oxygenSaturation: 97 },
      symptoms: ['Substernal pressure', 'Mild headache', 'Dizziness on standing'],
      diagnosis: 'Hypertensive Urgency, stabilized with IV Labetalol',
      treatmentPlan: 'Continue telemetry monitoring, step down to oral Amlodipine 10mg.',
      prescriptions: [
        { medicineName: 'Amlodipine', dosage: '10mg', frequency: 'Once daily', duration: '30 days' },
        { medicineName: 'Lisinopril', dosage: '20mg', frequency: 'Once daily', duration: '30 days' },
      ],
      labRequests: ['Cardiac Troponin I (q8h)', 'E/U/Cr & Liver Function Panel', '12-lead ECG'],
      doctorNotes: 'Patient responding well to antihypertensives. Chest pain resolved. Troponins remain negative x2.',
    },
    {
      patient: ibrahim._id,
      doctor: doctorBalogun._id,
      visitDate: new Date(Date.now() - 12 * 60 * 60 * 1000),
      reasonForVisit: 'Post-Surgical Wound Assessment',
      vitalSigns: { temperature: 36.8, bloodPressure: '124/78', pulseRate: 72, respiratoryRate: 16, oxygenSaturation: 99 },
      symptoms: ['Incisional tenderness, mild', 'Ambulating with support'],
      diagnosis: 'Uncomplicated post-operative status',
      treatmentPlan: 'Oral analgesics, advance to regular diet as tolerated.',
      prescriptions: [
        { medicineName: 'Paracetamol / Codeine', dosage: '500/30mg', frequency: 'Every 8 hours PRN', duration: '5 days' },
        { medicineName: 'Cefuroxime Axetil', dosage: '500mg', frequency: 'Twice daily', duration: '5 days' },
      ],
      labRequests: ['Full Blood Count (FBC)'],
      doctorNotes: 'Surgical site clean, intact, dry. No erythema or active bleeding. Bowel sounds present.',
    },
    {
      patient: chidinma._id,
      doctor: doctorAdesina._id,
      visitDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      reasonForVisit: 'Pre-discharge clinical evaluation and education',
      vitalSigns: { temperature: 36.6, bloodPressure: '118/74', pulseRate: 68, respiratoryRate: 14, oxygenSaturation: 99 },
      symptoms: ['None. Tolerating oral intake.'],
      diagnosis: 'Euglycemic recovery from DKA',
      treatmentPlan: 'Discharge home with follow-up at Yabatech Endocrinology Clinic in 2 weeks.',
      prescriptions: [
        { medicineName: 'Insulin Glargine', dosage: '20 units', frequency: 'At bedtime', duration: '90 days' },
        { medicineName: 'Glucometer Test Strips', dosage: '1 strip', frequency: 'As needed when BG > 14 mmol/L', duration: '30 days' },
      ],
      labRequests: ['HbA1c', 'Serum Electrolytes & Anion Gap'],
      doctorNotes: 'Anion gap normalized. Serum ketones negative. Patient demonstrated correct glucometer technique.',
    },
  ]);
  console.log('Seeded clinical encounters and vital sign records.');

  await Prescription.create([
    {
      prescriptionNumber: 'RX-2026-00001',
      patient: oluwaseun._id,
      prescribingDoctor: doctorOkafor._id,
      medicationName: 'Amlodipine 10mg',
      dosage: '10mg',
      frequency: 'Once daily',
      duration: '30 days',
      status: 'DISPENSED',
      dispensedBy: pharmacistUser._id,
      dispensedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
    {
      prescriptionNumber: 'RX-2026-00002',
      patient: oluwaseun._id,
      prescribingDoctor: doctorOkafor._id,
      medicationName: 'Lisinopril 20mg',
      dosage: '20mg',
      frequency: 'Once daily',
      duration: '30 days',
      status: 'DISPENSED',
      dispensedBy: pharmacistUser._id,
      dispensedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
    {
      prescriptionNumber: 'RX-2026-00003',
      patient: ibrahim._id,
      prescribingDoctor: doctorBalogun._id,
      medicationName: 'Paracetamol / Codeine 500/30mg',
      dosage: '500/30mg',
      frequency: 'Every 8 hours PRN',
      duration: '5 days',
      status: 'PENDING',
    },
    {
      prescriptionNumber: 'RX-2026-00004',
      patient: ibrahim._id,
      prescribingDoctor: doctorBalogun._id,
      medicationName: 'Cefuroxime Axetil 500mg',
      dosage: '500mg',
      frequency: 'Twice daily',
      duration: '5 days',
      status: 'PENDING',
    },
    {
      prescriptionNumber: 'RX-2026-00005',
      patient: chidinma._id,
      prescribingDoctor: doctorAdesina._id,
      medicationName: 'Insulin Glargine 20 units',
      dosage: '20 units',
      frequency: 'At bedtime',
      duration: '90 days',
      status: 'DISPENSED',
      dispensedBy: pharmacistUser._id,
      dispensedAt: new Date(Date.now() - 72 * 60 * 60 * 1000),
    },
  ]);
  console.log('Seeded clinical pharmacy prescriptions.');

  await Invoice.create([
    {
      invoiceNumber: 'INV-2026-00001',
      patient: oluwaseun._id,
      admission: adm1._id,
      encounterCategory: 'ICU Stay & Cardiac Telemetry',
      amount: 185000,
      status: 'PENDING',
    },
    {
      invoiceNumber: 'INV-2026-00002',
      patient: chidinma._id,
      admission: pastAdm._id,
      encounterCategory: 'DKA Emergency Management',
      amount: 120000,
      status: 'CLEARED',
      paymentMethod: 'CARD',
      paidAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
      settledBy: accountantUser._id,
    },
    {
      invoiceNumber: 'INV-2026-00003',
      patient: ibrahim._id,
      admission: adm2._id,
      encounterCategory: 'Surgical Monitoring & Theatre Fee',
      amount: 95000,
      status: 'PENDING',
    },
    {
      invoiceNumber: 'INV-2026-00004',
      patient: createdPatients[3]._id, // Funmilayo Bakare
      encounterCategory: 'Outpatient Consultation & Lab Screening',
      amount: 25000,
      status: 'CLEARED',
      paymentMethod: 'INSURANCE',
      paidAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
      settledBy: accountantUser._id,
    },
  ]);
  console.log('Seeded Yabatech Medical Center Naira (NGN) billing invoices & settlements.');

  // ── Lab Tests ──────────────────────────────────────────────────
  await LabTest.create([
    {
      labRequestNumber: 'LAB-2026-00001',
      patient: oluwaseun._id,
      requestedBy: doctorOkafor._id,
      testType: 'Full Blood Count (FBC) & Malaria Parasite (MP)',
      priority: 'URGENT',
      clinicalNotes: 'Patient presenting with elevated WBC. Rule out bacterial sepsis and severe malaria.',
      status: 'COMPLETED',
      sampleCollectedAt: new Date(Date.now() - 8 * 60 * 60 * 1000),
      processedBy: labStaffUser._id,
      resultSummary: 'WBC: 18.2 x10⁹/L (HIGH), RBC: 4.1, Hgb: 12.8g/dL, Platelets: 198,000, MP: Negative',
      resultNotes: 'Leukocytosis consistent with active bacterial infection. Recommend blood culture.',
      reportedAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
    },
    {
      labRequestNumber: 'LAB-2026-00002',
      patient: ibrahim._id,
      requestedBy: doctorBalogun._id,
      testType: 'Liver Function Test (LFT)',
      priority: 'ROUTINE',
      clinicalNotes: 'Post-operative monitoring. Check hepatic markers.',
      status: 'PROCESSING',
      sampleCollectedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      processedBy: labStaffUser._id,
    },
    {
      labRequestNumber: 'LAB-2026-00003',
      patient: oluwaseun._id,
      requestedBy: doctorAdesina._id,
      testType: 'Blood Culture & Sensitivity',
      priority: 'STAT',
      clinicalNotes: 'STAT — High fever 39.8°C, rigors. Rule out bacteremia.',
      status: 'PENDING',
    },
    {
      labRequestNumber: 'LAB-2026-00004',
      patient: createdPatients[3]._id,
      requestedBy: doctorOkafor._id,
      testType: 'Urinalysis & Microscopy (M/C/S)',
      priority: 'ROUTINE',
      clinicalNotes: 'Outpatient screening — check for UTI markers.',
      status: 'COMPLETED',
      sampleCollectedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      processedBy: labStaffUser._id,
      resultSummary: 'Urine: Clear, pH 6.2, Protein: Negative, Glucose: Negative, WBC: 2-5/HPF',
      resultNotes: 'Normal urinalysis. No evidence of urinary tract infection.',
      reportedAt: new Date(Date.now() - 20 * 60 * 60 * 1000),
    },
  ]);
  console.log('Seeded clinical lab test requests & results.');

  await AuditLog.create([
    { action: 'SYSTEM_BOOTSTRAP', username: 'SYSTEM', role: 'ADMIN', targetResource: 'System', details: { event: 'Yabatech Medical Center database initialized and seeded (Nigeria)' } },
    { action: 'REGISTER_PATIENT', username: 'receptionist', role: 'RECEPTIONIST', targetResource: 'Patient', resourceId: oluwaseun._id, details: { patientId: oluwaseun.patientId } },
    { action: 'ADMIT_PATIENT', username: 'dr.okafor', role: 'DOCTOR', targetResource: 'Admission', resourceId: adm1._id, details: { admissionNumber: adm1.admissionNumber, bed: icuBed.bedNumber } },
    { action: 'ADMIT_PATIENT', username: 'dr.balogun', role: 'DOCTOR', targetResource: 'Admission', resourceId: adm2._id, details: { admissionNumber: adm2.admissionNumber, bed: surgicalBed.bedNumber } },
  ]);
  console.log('Seeded audit logs.');

  console.log('🎉 Yabatech Medical Center Database Seeding Complete! System ready.');
  if (disconnect) {
    await disconnectDB();
  }
}

if (process.argv[1] && process.argv[1].includes('seed.js')) {
  runSeed(true).catch((err) => {
    console.error('Seeding error:', err);
    process.exit(1);
  });
}
