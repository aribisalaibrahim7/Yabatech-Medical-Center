const STORAGE_KEY = 'ymc_ehr_db_v1';

/**
 * Compact pure-JS SHA-256 implementation so cryptographic QR hashes work
 * identically in all browsers and non-HTTPS localhost contexts.
 */
export function sha256Hex(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;

  const hash = [];
  const k = [];
  let primeCounter = 0;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let msg = ascii + '\x80';
  while ((msg.length % 64) - 56) msg += '\x00';
  for (let i = 0; i < msg.length; i++) {
    const j = msg.charCodeAt(i);
    if (j >> 8) return '';
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0, 8);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash.pop();
      hash[4] = (hash[4] + temp1) | 0;
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export function generateId(prefix = 'id') {
  const rand = Math.random().toString(16).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateSequentialCode(db, counterKey, prefix) {
  const year = new Date().getFullYear();
  const fullKey = `${counterKey}_${year}`;
  const next = (db.counters[fullKey] || 0) + 1;
  db.counters[fullKey] = next;
  return `${prefix}-${year}-${String(next).padStart(5, '0')}`;
}

export function generateQrCodeData(patientId) {
  const entropy = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return sha256Hex(`${patientId}:${entropy}:yabatech_medical_center_lagos_2026`);
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password: _removed, ...safe } = user;
  return safe;
}

export function createSeedData() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

  const offices = [
    { _id: 'off_admin', name: 'Medical Director & Admin Office', type: 'ADMIN', department: 'Hospital Administration', location: 'Ground Floor - Yabatech Admin Wing', isActive: true },
    { _id: 'off_cardio', name: 'Cardiology & Medical Outpatient Clinic', type: 'DOCTOR', department: 'Cardiology & Internal Medicine', location: '1st Floor - Clinical Block A', isActive: true },
    { _id: 'off_surg', name: 'Surgery Consultation Office', type: 'DOCTOR', department: 'General Surgery', location: '2nd Floor - Surgical Wing', isActive: true },
    { _id: 'off_icu', name: 'ICU & Ward Nursing Station', type: 'NURSE', department: 'Intensive Care Unit', location: '2nd Floor - ICU Ward', isActive: true },
    { _id: 'off_recep', name: 'Front Desk & Admissions Unit', type: 'RECEPTIONIST', department: 'Front Desk & Admissions', location: 'Main Entrance - Yaba Campus Gate', isActive: true },
    { _id: 'off_pharm', name: 'Central Dispensary Pharmacy', type: 'PHARMACIST', department: 'Clinical Pharmacy', location: 'Ground Floor - Pharmacy Block', isActive: true },
    { _id: 'off_lab', name: 'Pathology & Diagnostics Lab', type: 'LAB_STAFF', department: 'Pathology & Lab', location: 'Ground Floor - Laboratory Wing', isActive: true },
    { _id: 'off_bill', name: 'Billing & NHIA Desk', type: 'ACCOUNTANT', department: 'Billing & Finance', location: 'Ground Floor - Finance & Bursary Block', isActive: true },
  ];

  const officeById = Object.fromEntries(offices.map((o) => [o._id, o]));

  const rawUsers = [
    { _id: 'usr_admin', username: 'admin', email: 'admin@yabatechmedical.ng', role: 'ADMIN', fullName: 'Dr. Adebayo Ogunleye (CMD)', department: 'Hospital Administration', officeId: 'off_admin' },
    { _id: 'usr_dr_adesina', username: 'dr.adesina', email: 'adesina@yabatechmedical.ng', role: 'DOCTOR', fullName: 'Dr. Olumide Adesina, MBBS', department: 'Cardiology & Internal Medicine', officeId: 'off_cardio' },
    { _id: 'usr_dr_okafor', username: 'dr.okafor', email: 'okafor@yabatechmedical.ng', role: 'DOCTOR', fullName: 'Dr. Chinedu Okafor, FWACP', department: 'Diagnostics & ICU', officeId: 'off_icu' },
    { _id: 'usr_dr_balogun', username: 'dr.balogun', email: 'balogun@yabatechmedical.ng', role: 'DOCTOR', fullName: 'Dr. Kemi Balogun, FWACS', department: 'General Surgery', officeId: 'off_surg' },
    { _id: 'usr_nurse_abiola', username: 'nurse.abiola', email: 'abiola@yabatechmedical.ng', role: 'NURSE', fullName: 'Matron Abiola Lawal, RN', department: 'Inpatient Ward', officeId: 'off_icu' },
    { _id: 'usr_nurse_zainab', username: 'nurse.zainab', email: 'zainab@yabatechmedical.ng', role: 'NURSE', fullName: 'Nurse Zainab Danjuma, RN', department: 'Emergency & ICU', officeId: 'off_icu' },
    { _id: 'usr_recep', username: 'receptionist', email: 'reception@yabatechmedical.ng', role: 'RECEPTIONIST', fullName: 'Toluwani Adeyemi', department: 'Front Desk & Admissions', officeId: 'off_recep' },
    { _id: 'usr_pharm', username: 'pharmacist', email: 'pharmacy@yabatechmedical.ng', role: 'PHARMACIST', fullName: 'Pharm. Emeka Nwosu, B.Pharm', department: 'Clinical Pharmacy', officeId: 'off_pharm' },
    { _id: 'usr_lab', username: 'labstaff', email: 'lab@yabatechmedical.ng', role: 'LAB_STAFF', fullName: 'Kunle Ajayi, AMLSCN', department: 'Pathology & Lab', officeId: 'off_lab' },
    { _id: 'usr_acct', username: 'accountant', email: 'billing@yabatechmedical.ng', role: 'ACCOUNTANT', fullName: 'Folake Williams, ACA', department: 'Billing & Finance', officeId: 'off_bill' },
  ];

  const users = rawUsers.map((u) => ({
    ...u,
    password: 'Hospital@2026',
    title: '',
    officeName: officeById[u.officeId]?.name || '',
    officeLocation: officeById[u.officeId]?.location || '',
    isActive: true,
    createdAt: hoursAgo(168),
  }));

  const wardsConfig = [
    { ward: 'ICU', rooms: ['101', '102'], bedsPerRoom: 2 },
    { ward: 'Pediatric', rooms: ['201', '202'], bedsPerRoom: 3 },
    { ward: 'Male Surgical', rooms: ['301', '302'], bedsPerRoom: 4 },
    { ward: 'Female Medical', rooms: ['401', '402'], bedsPerRoom: 4 },
    { ward: 'Emergency', rooms: ['ER-1', 'ER-2'], bedsPerRoom: 3 },
  ];

  const beds = [];
  wardsConfig.forEach((w) => {
    w.rooms.forEach((room) => {
      for (let b = 1; b <= w.bedsPerRoom; b++) {
        beds.push({
          _id: `bed_${room}_${b}`.toLowerCase(),
          bedNumber: `B-${room}-${b}`,
          ward: w.ward,
          roomNumber: room,
          status: 'AVAILABLE',
          currentAdmission: null,
        });
      }
    });
  });

  const year = new Date().getFullYear();
  const patients = [
    {
      _id: 'pat_1',
      patientId: `HOSP-${year}-00001`,
      fullName: 'Oluwaseun Adeyemi',
      dob: '1982-04-14T00:00:00.000Z',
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
      currentStatus: 'ADMITTED',
      cardStatus: 'ACTIVE',
      officeId: null,
      officeName: 'Cardiology & Medical Outpatient Clinic',
      officeLocation: '1st Floor - Clinical Block A',
      qrCodeData: sha256Hex(`HOSP-${year}-00001:seed:yabatech`),
      createdAt: hoursAgo(120),
    },
    {
      _id: 'pat_2',
      patientId: `HOSP-${year}-00002`,
      fullName: 'Chidinma Eze',
      dob: '1993-08-22T00:00:00.000Z',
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
      currentStatus: 'DISCHARGED',
      cardStatus: 'ACTIVE',
      officeId: null,
      officeName: 'ICU & Ward Nursing Station',
      officeLocation: '2nd Floor - ICU Ward',
      qrCodeData: sha256Hex(`HOSP-${year}-00002:seed:yabatech`),
      createdAt: hoursAgo(168),
    },
    {
      _id: 'pat_3',
      patientId: `HOSP-${year}-00003`,
      fullName: 'Ibrahim Musa',
      dob: '1970-11-03T00:00:00.000Z',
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
      currentStatus: 'ADMITTED',
      cardStatus: 'ACTIVE',
      officeId: null,
      officeName: 'Front Desk & Admissions Unit',
      officeLocation: 'Main Entrance - Yaba Campus Gate',
      qrCodeData: sha256Hex(`HOSP-${year}-00003:seed:yabatech`),
      createdAt: hoursAgo(96),
    },
    {
      _id: 'pat_4',
      patientId: `HOSP-${year}-00004`,
      fullName: 'Funmilayo Bakare',
      dob: '1996-02-17T00:00:00.000Z',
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
      currentStatus: 'OUTPATIENT',
      cardStatus: 'ACTIVE',
      officeId: null,
      officeName: 'Cardiology & Medical Outpatient Clinic',
      officeLocation: '1st Floor - Clinical Block A',
      qrCodeData: sha256Hex(`HOSP-${year}-00004:seed:yabatech`),
      createdAt: hoursAgo(72),
    },
    {
      _id: 'pat_5',
      patientId: `HOSP-${year}-00005`,
      fullName: 'Tobiloba Coker',
      dob: '2016-06-10T00:00:00.000Z',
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
      currentStatus: 'OUTPATIENT',
      cardStatus: 'ACTIVE',
      officeId: null,
      officeName: 'Front Desk & Admissions Unit',
      officeLocation: 'Main Entrance - Yaba Campus Gate',
      qrCodeData: sha256Hex(`HOSP-${year}-00005:seed:yabatech`),
      createdAt: hoursAgo(48),
    },
  ];

  const icuBed = beds.find((b) => b.ward === 'ICU');
  const surgicalBed = beds.find((b) => b.ward === 'Male Surgical');
  const pedBed = beds.find((b) => b.ward === 'Pediatric');

  const admissions = [
    {
      _id: 'adm_1',
      admissionNumber: `ADM-${year}-00001`,
      patient: 'pat_1',
      bed: icuBed._id,
      admissionDate: hoursAgo(36),
      reasonForAdmission: 'Severe acute hypertensive crisis with chest tightness',
      initialDiagnosis: 'Hypertensive Emergency & Rule-Out Myocardial Infarction',
      admissionType: 'EMERGENCY',
      attendingDoctor: 'usr_dr_okafor',
      attendingNurse: 'usr_nurse_abiola',
      status: 'ACTIVE',
      updatedAt: hoursAgo(36),
    },
    {
      _id: 'adm_2',
      admissionNumber: `ADM-${year}-00002`,
      patient: 'pat_3',
      bed: surgicalBed._id,
      admissionDate: hoursAgo(18),
      reasonForAdmission: 'Post-operative monitoring following inguinal hernia repair',
      initialDiagnosis: 'Inguinal Hernia - Post-Op Day 1',
      admissionType: 'SURGERY',
      attendingDoctor: 'usr_dr_balogun',
      attendingNurse: 'usr_nurse_abiola',
      status: 'ACTIVE',
      updatedAt: hoursAgo(18),
    },
    {
      _id: 'adm_3',
      admissionNumber: `ADM-${year}-00003`,
      patient: 'pat_2',
      bed: pedBed._id,
      admissionDate: hoursAgo(168),
      reasonForAdmission: 'Diabetic Ketoacidosis management',
      initialDiagnosis: 'Moderate DKA secondary to acute febrile illness',
      admissionType: 'EMERGENCY',
      attendingDoctor: 'usr_dr_adesina',
      attendingNurse: 'usr_nurse_abiola',
      status: 'DISCHARGED',
      updatedAt: hoursAgo(72),
    },
  ];

  icuBed.status = 'OCCUPIED';
  icuBed.currentAdmission = 'adm_1';
  surgicalBed.status = 'OCCUPIED';
  surgicalBed.currentAdmission = 'adm_2';

  const discharges = [
    {
      _id: 'dis_1',
      admission: 'adm_3',
      patient: 'pat_2',
      dischargeDate: hoursAgo(72),
      finalDiagnosis: 'Resolved DKA, Glycemic control stabilized',
      treatmentSummary: 'IV insulin protocol followed by resumption of subcutaneous basal-bolus regimen.',
      dischargeCondition: 'RECOVERED',
      dischargingDoctor: 'usr_dr_adesina',
      prescribedMedications: ['Insulin Glargine 20 units nightly', 'Insulin Lispro 4 units before meals'],
      billingStatus: 'CLEARED',
    },
  ];

  const medicalRecords = [
    {
      _id: 'rec_1',
      patient: 'pat_1',
      doctor: 'usr_dr_okafor',
      visitDate: hoursAgo(35),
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
      _id: 'rec_2',
      patient: 'pat_3',
      doctor: 'usr_dr_balogun',
      visitDate: hoursAgo(12),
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
      _id: 'rec_3',
      patient: 'pat_2',
      doctor: 'usr_dr_adesina',
      visitDate: hoursAgo(96),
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
  ];

  const prescriptions = [
    {
      _id: 'rx_1',
      prescriptionNumber: `RX-${year}-00001`,
      patient: 'pat_1',
      prescribingDoctor: 'usr_dr_okafor',
      medicationName: 'Amlodipine 10mg',
      dosage: '10mg',
      frequency: 'Once daily',
      duration: '30 days',
      status: 'DISPENSED',
      dispensedBy: 'usr_pharm',
      dispensedAt: hoursAgo(24),
      createdAt: hoursAgo(30),
    },
    {
      _id: 'rx_2',
      prescriptionNumber: `RX-${year}-00002`,
      patient: 'pat_1',
      prescribingDoctor: 'usr_dr_okafor',
      medicationName: 'Lisinopril 20mg',
      dosage: '20mg',
      frequency: 'Once daily',
      duration: '30 days',
      status: 'DISPENSED',
      dispensedBy: 'usr_pharm',
      dispensedAt: hoursAgo(24),
      createdAt: hoursAgo(30),
    },
    {
      _id: 'rx_3',
      prescriptionNumber: `RX-${year}-00003`,
      patient: 'pat_3',
      prescribingDoctor: 'usr_dr_balogun',
      medicationName: 'Paracetamol / Codeine 500/30mg',
      dosage: '500/30mg',
      frequency: 'Every 8 hours PRN',
      duration: '5 days',
      status: 'PENDING',
      dispensedBy: null,
      dispensedAt: null,
      createdAt: hoursAgo(12),
    },
    {
      _id: 'rx_4',
      prescriptionNumber: `RX-${year}-00004`,
      patient: 'pat_3',
      prescribingDoctor: 'usr_dr_balogun',
      medicationName: 'Cefuroxime Axetil 500mg',
      dosage: '500mg',
      frequency: 'Twice daily',
      duration: '5 days',
      status: 'PENDING',
      dispensedBy: null,
      dispensedAt: null,
      createdAt: hoursAgo(12),
    },
    {
      _id: 'rx_5',
      prescriptionNumber: `RX-${year}-00005`,
      patient: 'pat_2',
      prescribingDoctor: 'usr_dr_adesina',
      medicationName: 'Insulin Glargine 20 units',
      dosage: '20 units',
      frequency: 'At bedtime',
      duration: '90 days',
      status: 'DISPENSED',
      dispensedBy: 'usr_pharm',
      dispensedAt: hoursAgo(72),
      createdAt: hoursAgo(80),
    },
  ];

  const invoices = [
    {
      _id: 'inv_1',
      invoiceNumber: `INV-${year}-00001`,
      patient: 'pat_1',
      admission: 'adm_1',
      encounterCategory: 'ICU Stay & Cardiac Telemetry',
      amount: 185000,
      status: 'PENDING',
      paymentMethod: null,
      paidAt: null,
      settledBy: null,
      createdAt: hoursAgo(20),
    },
    {
      _id: 'inv_2',
      invoiceNumber: `INV-${year}-00002`,
      patient: 'pat_2',
      admission: 'adm_3',
      encounterCategory: 'DKA Emergency Management',
      amount: 120000,
      status: 'CLEARED',
      paymentMethod: 'CARD',
      paidAt: hoursAgo(48),
      settledBy: 'usr_acct',
      createdAt: hoursAgo(72),
    },
    {
      _id: 'inv_3',
      invoiceNumber: `INV-${year}-00003`,
      patient: 'pat_3',
      admission: 'adm_2',
      encounterCategory: 'Surgical Monitoring & Theatre Fee',
      amount: 95000,
      status: 'PENDING',
      paymentMethod: null,
      paidAt: null,
      settledBy: null,
      createdAt: hoursAgo(10),
    },
    {
      _id: 'inv_4',
      invoiceNumber: `INV-${year}-00004`,
      patient: 'pat_4',
      admission: null,
      encounterCategory: 'Outpatient Consultation & Lab Screening',
      amount: 25000,
      status: 'CLEARED',
      paymentMethod: 'INSURANCE',
      paidAt: hoursAgo(12),
      settledBy: 'usr_acct',
      createdAt: hoursAgo(18),
    },
  ];

  const labTests = [
    {
      _id: 'lab_1',
      labRequestNumber: `LAB-${year}-00001`,
      patient: 'pat_1',
      requestedBy: 'usr_dr_okafor',
      testType: 'Full Blood Count (FBC) & Malaria Parasite (MP)',
      priority: 'URGENT',
      clinicalNotes: 'Patient presenting with elevated WBC. Rule out bacterial sepsis and severe malaria.',
      status: 'COMPLETED',
      sampleCollectedAt: hoursAgo(8),
      processedBy: 'usr_lab',
      resultSummary: 'WBC: 18.2 x10⁹/L (HIGH), RBC: 4.1, Hgb: 12.8g/dL, Platelets: 198,000, MP: Negative',
      resultNotes: 'Leukocytosis consistent with active bacterial infection. Recommend blood culture.',
      reportedAt: hoursAgo(5),
      createdAt: hoursAgo(10),
    },
    {
      _id: 'lab_2',
      labRequestNumber: `LAB-${year}-00002`,
      patient: 'pat_3',
      requestedBy: 'usr_dr_balogun',
      testType: 'Liver Function Test (LFT)',
      priority: 'ROUTINE',
      clinicalNotes: 'Post-operative monitoring. Check hepatic markers.',
      status: 'PROCESSING',
      sampleCollectedAt: hoursAgo(2),
      processedBy: 'usr_lab',
      resultSummary: '',
      resultNotes: '',
      reportedAt: null,
      createdAt: hoursAgo(4),
    },
    {
      _id: 'lab_3',
      labRequestNumber: `LAB-${year}-00003`,
      patient: 'pat_1',
      requestedBy: 'usr_dr_adesina',
      testType: 'Blood Culture & Sensitivity',
      priority: 'STAT',
      clinicalNotes: 'STAT — High fever 39.8°C, rigors. Rule out bacteremia.',
      status: 'PENDING',
      sampleCollectedAt: null,
      processedBy: null,
      resultSummary: '',
      resultNotes: '',
      reportedAt: null,
      createdAt: hoursAgo(2),
    },
    {
      _id: 'lab_4',
      labRequestNumber: `LAB-${year}-00004`,
      patient: 'pat_4',
      requestedBy: 'usr_dr_okafor',
      testType: 'Urinalysis & Microscopy (M/C/S)',
      priority: 'ROUTINE',
      clinicalNotes: 'Outpatient screening — check for UTI markers.',
      status: 'COMPLETED',
      sampleCollectedAt: hoursAgo(24),
      processedBy: 'usr_lab',
      resultSummary: 'Urine: Clear, pH 6.2, Protein: Negative, Glucose: Negative, WBC: 2-5/HPF',
      resultNotes: 'Normal urinalysis. No evidence of urinary tract infection.',
      reportedAt: hoursAgo(20),
      createdAt: hoursAgo(28),
    },
  ];

  const auditLogs = [
    {
      _id: 'aud_1',
      timestamp: hoursAgo(48),
      action: 'SYSTEM_BOOTSTRAP',
      username: 'SYSTEM',
      role: 'ADMIN',
      targetResource: 'System',
      resourceId: null,
      ipAddress: '127.0.0.1 (Local Browser)',
      details: { event: 'Yabatech Medical Center local browser database initialized (Nigeria)' },
    },
    {
      _id: 'aud_2',
      timestamp: hoursAgo(38),
      action: 'REGISTER_PATIENT',
      username: 'receptionist',
      role: 'RECEPTIONIST',
      targetResource: 'Patient',
      resourceId: 'pat_1',
      ipAddress: '127.0.0.1 (Local Browser)',
      details: { patientId: `HOSP-${year}-00001` },
    },
    {
      _id: 'aud_3',
      timestamp: hoursAgo(36),
      action: 'ADMIT_PATIENT',
      username: 'dr.okafor',
      role: 'DOCTOR',
      targetResource: 'Admission',
      resourceId: 'adm_1',
      ipAddress: '127.0.0.1 (Local Browser)',
      details: { admissionNumber: `ADM-${year}-00001`, bed: icuBed.bedNumber },
    },
    {
      _id: 'aud_4',
      timestamp: hoursAgo(18),
      action: 'ADMIT_PATIENT',
      username: 'dr.balogun',
      role: 'DOCTOR',
      targetResource: 'Admission',
      resourceId: 'adm_2',
      ipAddress: '127.0.0.1 (Local Browser)',
      details: { admissionNumber: `ADM-${year}-00002`, bed: surgicalBed.bedNumber },
    },
  ];

  return {
    offices,
    users,
    beds,
    patients,
    admissions,
    discharges,
    medicalRecords,
    prescriptions,
    invoices,
    labTests,
    auditLogs,
    counters: {
      [`patient_${year}`]: 5,
      [`admission_${year}`]: 3,
      [`prescription_${year}`]: 5,
      [`invoice_${year}`]: 4,
      [`lab_${year}`]: 4,
    },
  };
}

export function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.patients)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Reinitializing local database due to storage read error:', err);
  }

  const seeded = createSeedData();
  saveDb(seeded);
  return seeded;
}

export function saveDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetDb() {
  const seeded = createSeedData();
  saveDb(seeded);
  return seeded;
}
