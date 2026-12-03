import {
  loadDb,
  saveDb,
  generateId,
  generateSequentialCode,
  generateQrCodeData,
  sanitizeUser,
} from './localDb';

const TOKEN_PREFIX = 'ymc.';

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') {
    return headers.get(name) || headers.get(name.toLowerCase());
  }
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return null;
}

function parseBody(options) {
  if (!options || !options.body) return {};
  if (typeof options.body === 'string') {
    try {
      return JSON.parse(options.body);
    } catch {
      return {};
    }
  }
  return options.body;
}

function issueToken(user) {
  const payload = {
    id: user._id,
    username: user.username,
    role: user.role,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  return TOKEN_PREFIX + btoa(JSON.stringify(payload));
}

function decodeToken(token) {
  if (!token || !token.startsWith(TOKEN_PREFIX)) return null;
  try {
    const parsed = JSON.parse(atob(token.slice(TOKEN_PREFIX.length)));
    if (!parsed || !parsed.id || (parsed.exp && parsed.exp < Date.now())) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(headers) {
  const authHeader = getHeader(headers, 'Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

function authenticate(headers, db) {
  const token = extractBearer(headers);
  if (!token) {
    return {
      error: jsonResponse(401, {
        success: false,
        data: null,
        message: 'Access denied: No authentication token provided',
      }),
    };
  }

  const decoded = decodeToken(token);
  if (!decoded) {
    return {
      error: jsonResponse(403, {
        success: false,
        data: null,
        message: 'Invalid or expired authentication token',
      }),
    };
  }

  const user = db.users.find((u) => u._id === decoded.id && u.isActive);
  if (!user) {
    return {
      error: jsonResponse(403, {
        success: false,
        data: null,
        message: 'User account is inactive or no longer exists',
      }),
    };
  }

  return { user };
}

function requireRoles(user, allowedRoles) {
  if (!allowedRoles.includes(user.role)) {
    return jsonResponse(403, {
      success: false,
      data: null,
      message: `Forbidden: Role '${user.role}' lacks permission for this action. Required: ${allowedRoles.join(', ')}`,
    });
  }
  return null;
}

function appendAudit(db, { action, user, targetResource, resourceId = null, details = {} }) {
  db.auditLogs.unshift({
    _id: generateId('aud'),
    timestamp: new Date().toISOString(),
    action,
    username: user?.username || 'PUBLIC_SCANNER',
    role: user?.role || 'PUBLIC',
    targetResource,
    resourceId,
    ipAddress: '127.0.0.1 (Local Browser)',
    details,
  });
}

function populateAdmission(adm, db) {
  if (!adm) return null;
  const patient = db.patients.find((p) => p._id === adm.patient) || null;
  const bed = db.beds.find((b) => b._id === adm.bed) || null;
  const attendingDoctor = sanitizeUser(db.users.find((u) => u._id === adm.attendingDoctor)) || null;
  const attendingNurse = sanitizeUser(db.users.find((u) => u._id === adm.attendingNurse)) || null;
  return {
    ...adm,
    patient,
    bed,
    attendingDoctor,
    attendingNurse,
  };
}

function populatePrescription(rx, db) {
  return {
    ...rx,
    patient: db.patients.find((p) => p._id === rx.patient) || null,
    prescribingDoctor: sanitizeUser(db.users.find((u) => u._id === rx.prescribingDoctor)) || null,
    dispensedBy: sanitizeUser(db.users.find((u) => u._id === rx.dispensedBy)) || null,
  };
}

function populateInvoice(inv, db) {
  return {
    ...inv,
    patient: db.patients.find((p) => p._id === inv.patient) || null,
    settledBy: sanitizeUser(db.users.find((u) => u._id === inv.settledBy)) || null,
  };
}

function populateLabTest(test, db) {
  const patient = db.patients.find((p) => p._id === test.patient);
  const requestedBy = db.users.find((u) => u._id === test.requestedBy);
  const processedBy = db.users.find((u) => u._id === test.processedBy);
  return {
    ...test,
    patient: patient
      ? { _id: patient._id, fullName: patient.fullName, patientId: patient.patientId, bloodGroup: patient.bloodGroup }
      : null,
    requestedBy: requestedBy
      ? { _id: requestedBy._id, fullName: requestedBy.fullName, role: requestedBy.role, department: requestedBy.department }
      : null,
    processedBy: processedBy
      ? { _id: processedBy._id, fullName: processedBy.fullName, role: processedBy.role, department: processedBy.department }
      : null,
  };
}

function buildBedGrid(db) {
  const sortedBeds = [...db.beds].sort((a, b) =>
    a.ward.localeCompare(b.ward) ||
    a.roomNumber.localeCompare(b.roomNumber) ||
    a.bedNumber.localeCompare(b.bedNumber)
  );

  const hydratedBeds = sortedBeds.map((bed) => {
    if (!bed.currentAdmission) return { ...bed, currentAdmission: null };
    const adm = db.admissions.find((a) => a._id === bed.currentAdmission);
    if (!adm) return { ...bed, currentAdmission: null };
    const patient = db.patients.find((p) => p._id === adm.patient);
    const doctor = db.users.find((u) => u._id === adm.attendingDoctor);
    return {
      ...bed,
      currentAdmission: {
        ...adm,
        patient: patient
          ? { _id: patient._id, fullName: patient.fullName, patientId: patient.patientId, gender: patient.gender, bloodGroup: patient.bloodGroup }
          : null,
        attendingDoctor: doctor
          ? { _id: doctor._id, fullName: doctor.fullName, department: doctor.department }
          : null,
      },
    };
  });

  const grouped = hydratedBeds.reduce((acc, bed) => {
    const ward = bed.ward || 'General';
    if (!acc[ward]) acc[ward] = [];
    acc[ward].push(bed);
    return acc;
  }, {});

  return { total: hydratedBeds.length, grouped, beds: hydratedBeds };
}

export async function handleLocalApiRequest(input, options = {}) {
  const rawUrl = typeof input === 'string' ? input : input?.url || '';
  const urlObj = new URL(rawUrl, 'http://localhost');
  const path = urlObj.pathname;
  const query = urlObj.searchParams;
  const method = (options.method || (typeof input !== 'string' && input?.method) || 'GET').toUpperCase();
  const headers = options.headers || (typeof input !== 'string' ? input?.headers : {});
  const body = parseBody(options);

  const db = loadDb();

  // ── Health ─────────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/health') {
    return jsonResponse(200, {
      success: true,
      data: { status: 'HEALTHY', mode: 'FRONTEND_LOCAL', timestamp: new Date().toISOString() },
      message: 'Yabatech Medical Center EHR-HMS Local Engine is operational',
    });
  }

  // ── Auth ───────────────────────────────────────────────────────
  if (method === 'POST' && path === '/api/auth/login') {
    const { username, password } = body;
    if (!username || !password) {
      return jsonResponse(400, { success: false, data: null, message: 'Username and password are required' });
    }
    const user = db.users.find((u) => u.username === username && u.isActive);
    if (!user || user.password !== password) {
      return jsonResponse(401, { success: false, data: null, message: 'Invalid credentials' });
    }
    const token = issueToken(user);
    appendAudit(db, {
      action: 'USER_LOGIN',
      user,
      targetResource: 'User',
      resourceId: user._id,
      details: { role: user.role, username: user.username },
    });
    saveDb(db);
    return jsonResponse(200, {
      success: true,
      data: { token, user: sanitizeUser(user) },
      message: 'Login successful',
    });
  }

  if (method === 'POST' && path === '/api/auth/quick-switch') {
    const { role } = body;
    const validRoles = ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_STAFF', 'ACCOUNTANT', 'PATIENT'];
    if (!role || !validRoles.includes(role)) {
      return jsonResponse(400, { success: false, data: null, message: 'Valid role is required' });
    }
    const user = db.users.find((u) => u.role === role && u.isActive);
    if (!user) {
      return jsonResponse(404, { success: false, data: null, message: `No active user found for role ${role}.` });
    }
    const token = issueToken(user);
    return jsonResponse(200, {
      success: true,
      data: { token, user: sanitizeUser(user) },
      message: `Switched to ${role} persona`,
    });
  }

  if (method === 'GET' && path === '/api/auth/me') {
    const auth = authenticate(headers, db);
    if (auth.error) return auth.error;
    return jsonResponse(200, { success: true, data: sanitizeUser(auth.user), message: 'User profile retrieved' });
  }

  if (method === 'POST' && path === '/api/auth/register') {
    const auth = authenticate(headers, db);
    if (auth.error) return auth.error;
    const forbidden = requireRoles(auth.user, ['ADMIN']);
    if (forbidden) return forbidden;

    const { username, email, password, role, fullName, department, officeId, officeName, officeLocation, title } = body;
    if (!username || !email || !password || !role || !fullName || !department) {
      return jsonResponse(400, { success: false, data: null, message: 'Username, email, password, role, fullName, and department are required' });
    }
    if (db.users.some((u) => u.username === username || u.email.toLowerCase() === email.toLowerCase())) {
      return jsonResponse(409, { success: false, data: null, message: 'A user with that username or email already exists' });
    }
    const office = officeId ? db.offices.find((o) => o._id === officeId && o.isActive) : null;
    const newUser = {
      _id: generateId('usr'),
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      fullName: fullName.trim(),
      title: title?.trim() || '',
      department: department.trim(),
      officeId: office?._id || officeId || null,
      officeName: office?.name || officeName || '',
      officeLocation: office?.location || officeLocation || '',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    appendAudit(db, { action: 'USER_REGISTER', user: auth.user, targetResource: 'User', resourceId: newUser._id, details: { role, username } });
    saveDb(db);
    return jsonResponse(201, { success: true, data: sanitizeUser(newUser), message: 'Staff profile created successfully' });
  }

  // ── Public or Staff QR Scan ────────────────────────────────────
  if (method === 'POST' && path === '/api/qr/scan') {
    const { qrCodeData } = body;
    if (!qrCodeData) {
      return jsonResponse(400, { success: false, data: null, message: 'QR code data hash is required' });
    }
    const patient = db.patients.find((p) => p.qrCodeData === qrCodeData);
    if (!patient) {
      return jsonResponse(404, { success: false, data: null, message: 'Invalid, deactivated, or expired QR Identity code.' });
    }

    const token = extractBearer(headers);
    const decoded = decodeToken(token);
    const staff = decoded ? db.users.find((u) => u._id === decoded.id && u.isActive) : null;

    if (!staff) {
      appendAudit(db, {
        action: 'PUBLIC_QR_EMERGENCY_SCAN',
        user: null,
        targetResource: 'Patient',
        resourceId: patient._id,
        details: { patientId: patient.patientId, bloodGroup: patient.bloodGroup, accessLevel: 'PUBLIC_ZERO_PII' },
      });
      saveDb(db);
      return jsonResponse(200, {
        success: true,
        data: {
          patientId: patient.patientId,
          bloodGroup: patient.bloodGroup,
          genotype: patient.genotype,
          allergies: patient.allergies || [],
          cardStatus: patient.cardStatus,
          currentStatus: patient.currentStatus,
          isAdmitted: patient.currentStatus === 'ADMITTED',
          accessLevel: 'PUBLIC_ZERO_PII',
          verifiedAt: new Date().toISOString(),
        },
        message: 'Public Emergency Clinical Indicators retrieved with Zero PII Leakage',
      });
    }

    const activeAdm = db.admissions.find((a) => a.patient === patient._id && a.status === 'ACTIVE');
    const bed = activeAdm ? db.beds.find((b) => b._id === activeAdm.bed) : null;
    const doctor = activeAdm ? db.users.find((u) => u._id === activeAdm.attendingDoctor) : null;
    const latestRec = [...db.medicalRecords]
      .filter((r) => r.patient === patient._id)
      .sort((a, b) => new Date(b.visitDate) - new Date(a.visitDate))[0];

    appendAudit(db, {
      action: 'SCAN_QR_CLINICAL_LOOKUP',
      user: staff,
      targetResource: 'Patient',
      resourceId: patient._id,
      details: { patientId: patient.patientId, staffRole: staff.role, accessLevel: 'STAFF_AUTHENTICATED' },
    });
    saveDb(db);

    return jsonResponse(200, {
      success: true,
      data: {
        patientId: patient.patientId,
        fullName: patient.fullName,
        dob: patient.dob,
        age: Math.floor((Date.now() - new Date(patient.dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
        gender: patient.gender,
        bloodGroup: patient.bloodGroup,
        genotype: patient.genotype,
        allergies: patient.allergies || [],
        existingConditions: patient.existingConditions || [],
        emergencyContact: {
          relationship: patient.emergencyContact?.relationship || 'Family Contact',
          phone: patient.emergencyContact?.phone || 'Not Provided',
        },
        currentStatus: patient.currentStatus,
        cardStatus: patient.cardStatus,
        location: activeAdm && bed
          ? { ward: bed.ward, roomNumber: bed.roomNumber, bedNumber: bed.bedNumber, attendingDoctor: doctor?.fullName }
          : null,
        recentVitals: latestRec?.vitalSigns || null,
        activePrescriptions: latestRec?.prescriptions || [],
        accessLevel: 'STAFF_AUTHENTICATED',
        verifiedBy: staff.fullName,
        verifiedAt: new Date().toISOString(),
      },
      message: 'Full Clinical Overview retrieved securely for authorized staff',
    });
  }

  // All remaining endpoints require authentication
  const auth = authenticate(headers, db);
  if (auth.error) return auth.error;
  const user = auth.user;

  // ── Dashboard ──────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/dashboard/stats') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();

    const totalPatients = db.patients.length;
    const admittedPatients = db.patients.filter((p) => p.currentStatus === 'ADMITTED').length;
    const totalBeds = db.beds.length;
    const availableBeds = db.beds.filter((b) => b.status === 'AVAILABLE').length;
    const occupiedBeds = db.beds.filter((b) => b.status === 'OCCUPIED').length;
    const admittedToday = db.admissions.filter((a) => new Date(a.admissionDate).getTime() >= todayMs).length;
    const dischargedToday = db.discharges.filter((d) => new Date(d.dischargeDate).getTime() >= todayMs).length;
    const estimatedRevenue = db.invoices
      .filter((inv) => inv.status === 'CLEARED')
      .reduce((sum, inv) => sum + (inv.amount || 0), 0);

    return jsonResponse(200, {
      success: true,
      data: {
        totalPatients,
        admittedPatients,
        totalBeds,
        availableBeds,
        occupiedBeds,
        occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
        admittedToday,
        dischargedToday,
        estimatedRevenue,
      },
      message: 'Dashboard statistics retrieved',
    });
  }

  if (method === 'GET' && path === '/api/dashboard/charts') {
    const timeline = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toLocaleDateString('en-NG', { weekday: 'short', month: 'numeric', day: 'numeric' });
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0).getTime();
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

      const admissionsCount = db.admissions.filter((a) => {
        const t = new Date(a.admissionDate).getTime();
        return t >= start && t <= end;
      }).length;

      const dischargesCount = db.discharges.filter((dis) => {
        const t = new Date(dis.dischargeDate).getTime();
        return t >= start && t <= end;
      }).length;

      timeline.push({ date: dayStr, admissions: admissionsCount, discharges: dischargesCount });
    }

    const wardMap = {};
    db.beds.forEach((bed) => {
      if (!wardMap[bed.ward]) wardMap[bed.ward] = { ward: bed.ward, total: 0, occupied: 0, available: 0 };
      wardMap[bed.ward].total += 1;
      if (bed.status === 'OCCUPIED') wardMap[bed.ward].occupied += 1;
      if (bed.status === 'AVAILABLE') wardMap[bed.ward].available += 1;
    });

    return jsonResponse(200, {
      success: true,
      data: { timeline, wardOccupancy: Object.values(wardMap) },
      message: 'Chart metrics retrieved',
    });
  }

  // ── Patients ───────────────────────────────────────────────────
  if (method === 'POST' && path === '/api/patients/register') {
    const forbidden = requireRoles(user, ['ADMIN', 'RECEPTIONIST']);
    if (forbidden) return forbidden;

    const { fullName, dob, gender, phone, email, address, emergencyContact, bloodGroup, genotype, allergies, existingConditions, photoUrl } = body;
    if (!fullName || !dob || !gender || !phone || !bloodGroup || !genotype) {
      return jsonResponse(400, {
        success: false,
        data: null,
        message: 'Missing required registration fields (fullName, dob, gender, phone, bloodGroup, genotype)',
      });
    }

    const patientId = generateSequentialCode(db, 'patient', 'HOSP');
    const qrCodeData = generateQrCodeData(patientId);
    const patient = {
      _id: generateId('pat'),
      patientId,
      fullName: fullName.trim(),
      photoUrl: photoUrl || '',
      dob: new Date(dob).toISOString(),
      gender,
      phone: phone.trim(),
      email: email || '',
      address: address || '',
      emergencyContact: emergencyContact || { name: '', relationship: '', phone: '' },
      bloodGroup,
      genotype,
      allergies: Array.isArray(allergies) ? allergies.filter(Boolean) : allergies ? [allergies] : [],
      existingConditions: Array.isArray(existingConditions)
        ? existingConditions.filter(Boolean)
        : existingConditions
          ? [existingConditions]
          : [],
      currentStatus: 'OUTPATIENT',
      cardStatus: 'ACTIVE',
      officeId: null,
      officeName: user.officeName || '',
      officeLocation: user.officeLocation || '',
      qrCodeData,
      createdAt: new Date().toISOString(),
    };

    db.patients.unshift(patient);
    appendAudit(db, {
      action: 'REGISTER_PATIENT',
      user,
      targetResource: 'Patient',
      resourceId: patient._id,
      details: { patientId, fullName: patient.fullName, bloodGroup, genotype },
    });
    saveDb(db);
    return jsonResponse(201, { success: true, data: patient, message: `Patient registered successfully with ID: ${patientId}` });
  }

  if (method === 'GET' && path === '/api/patients') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_STAFF', 'ACCOUNTANT']);
    if (forbidden) return forbidden;

    const q = (query.get('query') || '').toLowerCase();
    const status = query.get('status') || '';
    const page = Number(query.get('page') || 1);
    const limit = Number(query.get('limit') || 50);

    let list = [...db.patients].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (status) list = list.filter((p) => p.currentStatus === status);
    if (q) {
      list = list.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.patientId.toLowerCase().includes(q) ||
          (p.phone || '').toLowerCase().includes(q)
      );
    }

    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit);
    return jsonResponse(200, {
      success: true,
      data: { patients: paged, total, page, pages: Math.max(1, Math.ceil(total / limit)) },
      message: 'Patients retrieved',
    });
  }

  if (method === 'GET' && path === '/api/patients/search') {
    const q = (query.get('query') || '').toLowerCase();
    if (!q) return jsonResponse(200, { success: true, data: [], message: 'No search term' });
    const matches = db.patients
      .filter((p) => p.fullName.toLowerCase().includes(q) || p.patientId.toLowerCase().includes(q) || (p.phone || '').toLowerCase().includes(q))
      .slice(0, 15);
    return jsonResponse(200, { success: true, data: matches, message: `Found ${matches.length} matching patients` });
  }

  const patientRecordsMatch = path.match(/^\/api\/patients\/([^/]+)\/medical-records$/);
  if (method === 'GET' && patientRecordsMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE']);
    if (forbidden) return forbidden;
    const patientId = patientRecordsMatch[1];
    const records = db.medicalRecords
      .filter((r) => r.patient === patientId)
      .sort((a, b) => new Date(b.visitDate) - new Date(a.visitDate))
      .map((r) => ({
        ...r,
        doctor: sanitizeUser(db.users.find((u) => u._id === r.doctor)) || null,
      }));
    return jsonResponse(200, { success: true, data: records, message: 'Medical records retrieved' });
  }

  const replaceCardMatch = path.match(/^\/api\/patients\/([^/]+)\/replace-card$/);
  if (method === 'POST' && replaceCardMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'RECEPTIONIST']);
    if (forbidden) return forbidden;
    const patient = db.patients.find((p) => p._id === replaceCardMatch[1]);
    if (!patient) return jsonResponse(404, { success: false, data: null, message: 'Patient not found' });

    const oldQr = patient.qrCodeData;
    const newQr = generateQrCodeData(patient.patientId);
    patient.qrCodeData = newQr;
    patient.cardStatus = 'ACTIVE';

    appendAudit(db, {
      action: 'REPLACE_ID_CARD',
      user,
      targetResource: 'Patient',
      resourceId: patient._id,
      details: {
        patientId: patient.patientId,
        oldQrHash: `${oldQr.slice(0, 10)}...`,
        newQrHash: `${newQr.slice(0, 10)}...`,
        reason: body.reason || 'Card Replaced by Staff',
      },
    });
    saveDb(db);
    return jsonResponse(200, { success: true, data: patient, message: 'Patient ID card has been reissued with a fresh secure QR code hash' });
  }

  const patientByIdMatch = path.match(/^\/api\/patients\/([^/]+)$/);
  if (method === 'GET' && patientByIdMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST']);
    if (forbidden) return forbidden;
    const patient = db.patients.find((p) => p._id === patientByIdMatch[1]);
    if (!patient) return jsonResponse(404, { success: false, data: null, message: 'Patient not found' });

    const activeAdm = db.admissions.find((a) => a.patient === patient._id && a.status === 'ACTIVE');
    return jsonResponse(200, {
      success: true,
      data: { patient, activeAdmission: populateAdmission(activeAdm, db) },
      message: 'Patient retrieved',
    });
  }

  // ── Beds ───────────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/beds/grid') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST']);
    if (forbidden) return forbidden;
    return jsonResponse(200, { success: true, data: buildBedGrid(db), message: 'Bed grid retrieved' });
  }

  if (method === 'GET' && path === '/api/beds/summary') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST']);
    if (forbidden) return forbidden;
    const formatted = {};
    db.beds.forEach((b) => {
      if (!formatted[b.ward]) formatted[b.ward] = { AVAILABLE: 0, OCCUPIED: 0, RESERVED: 0, MAINTENANCE: 0, TOTAL: 0 };
      formatted[b.ward][b.status] = (formatted[b.ward][b.status] || 0) + 1;
      formatted[b.ward].TOTAL += 1;
    });
    return jsonResponse(200, { success: true, data: formatted, message: 'Bed occupancy summary retrieved' });
  }

  const bedStatusMatch = path.match(/^\/api\/beds\/([^/]+)\/status$/);
  if (method === 'PATCH' && bedStatusMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE']);
    if (forbidden) return forbidden;
    const bed = db.beds.find((b) => b._id === bedStatusMatch[1]);
    if (!bed) return jsonResponse(404, { success: false, message: 'Bed not found' });
    if (bed.status === 'OCCUPIED' && body.status !== 'OCCUPIED') {
      return jsonResponse(400, { success: false, message: 'Cannot manually change status of an occupied bed. Discharge patient first.' });
    }
    bed.status = body.status;
    saveDb(db);
    return jsonResponse(200, { success: true, data: bed, message: `Bed status updated to ${body.status}` });
  }

  // ── Admissions & Discharges ────────────────────────────────────
  if (method === 'GET' && path === '/api/admissions/active') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST']);
    if (forbidden) return forbidden;
    const active = db.admissions
      .filter((a) => a.status === 'ACTIVE')
      .sort((a, b) => new Date(b.admissionDate) - new Date(a.admissionDate))
      .map((a) => populateAdmission(a, db));
    return jsonResponse(200, { success: true, data: active, message: `Retrieved ${active.length} active admissions` });
  }

  if (method === 'GET' && path === '/api/admissions/history') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST']);
    if (forbidden) return forbidden;
    const history = db.admissions
      .filter((a) => a.status === 'DISCHARGED')
      .sort((a, b) => new Date(b.updatedAt || b.admissionDate) - new Date(a.updatedAt || a.admissionDate))
      .slice(0, 50)
      .map((a) => populateAdmission(a, db));
    return jsonResponse(200, { success: true, data: history, message: 'Discharged admissions retrieved' });
  }

  if (method === 'POST' && path === '/api/admissions/admit') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'RECEPTIONIST']);
    if (forbidden) return forbidden;

    const { patientId, bedId, reasonForAdmission, initialDiagnosis, admissionType = 'ROUTINE', attendingDoctorId, attendingNurseId } = body;
    if (!patientId || !bedId || !reasonForAdmission || !initialDiagnosis) {
      return jsonResponse(400, {
        success: false,
        data: null,
        message: 'Missing required admission parameters (patientId, bedId, reasonForAdmission, initialDiagnosis)',
      });
    }

    const bed = db.beds.find((b) => b._id === bedId);
    if (!bed) return jsonResponse(404, { success: false, data: null, message: 'Selected Bed does not exist' });
    if (bed.status !== 'AVAILABLE') {
      return jsonResponse(409, {
        success: false,
        data: null,
        message: `Bed ${bed.bedNumber} in ${bed.ward} is currently ${bed.status}. Double-booking mutex prevented admission.`,
      });
    }

    const patient = db.patients.find((p) => p._id === patientId);
    if (!patient) return jsonResponse(404, { success: false, data: null, message: 'Patient not found' });
    if (patient.currentStatus === 'ADMITTED') {
      return jsonResponse(400, {
        success: false,
        data: null,
        message: `Patient ${patient.fullName} (${patient.patientId}) already has an active admission.`,
      });
    }

    const admissionNumber = generateSequentialCode(db, 'admission', 'ADM');
    const admission = {
      _id: generateId('adm'),
      admissionNumber,
      patient: patient._id,
      bed: bed._id,
      reasonForAdmission,
      initialDiagnosis,
      admissionType,
      attendingDoctor: attendingDoctorId || user._id,
      attendingNurse: attendingNurseId || null,
      status: 'ACTIVE',
      admissionDate: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.admissions.unshift(admission);
    bed.status = 'OCCUPIED';
    bed.currentAdmission = admission._id;
    patient.currentStatus = 'ADMITTED';

    appendAudit(db, {
      action: 'ADMIT_PATIENT',
      user,
      targetResource: 'Admission',
      resourceId: admission._id,
      details: { admissionNumber, patientId: patient.patientId, bedNumber: bed.bedNumber, ward: bed.ward, admissionType },
    });
    saveDb(db);

    return jsonResponse(201, {
      success: true,
      data: { admission: populateAdmission(admission, db), bed, patient },
      message: `Patient admitted successfully to ${bed.ward} Bed ${bed.bedNumber} (${admissionNumber})`,
    });
  }

  if (method === 'POST' && path === '/api/admissions/discharge') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR']);
    if (forbidden) return forbidden;

    const { admissionId, finalDiagnosis, treatmentSummary, dischargeCondition = 'RECOVERED', prescribedMedications = [], billingStatus = 'PENDING' } = body;
    if (!admissionId || !finalDiagnosis || !treatmentSummary) {
      return jsonResponse(400, {
        success: false,
        data: null,
        message: 'Missing required discharge parameters (admissionId, finalDiagnosis, treatmentSummary)',
      });
    }

    const admission = db.admissions.find((a) => a._id === admissionId && a.status === 'ACTIVE');
    if (!admission) {
      return jsonResponse(404, { success: false, data: null, message: 'Active admission record not found for the given ID' });
    }

    const discharge = {
      _id: generateId('dis'),
      admission: admission._id,
      patient: admission.patient,
      dischargeDate: new Date().toISOString(),
      finalDiagnosis,
      treatmentSummary,
      dischargeCondition,
      dischargingDoctor: user._id,
      prescribedMedications: Array.isArray(prescribedMedications) ? prescribedMedications : [prescribedMedications],
      billingStatus,
    };

    db.discharges.unshift(discharge);
    admission.status = 'DISCHARGED';
    admission.updatedAt = new Date().toISOString();

    const bed = db.beds.find((b) => b._id === admission.bed);
    if (bed) {
      bed.status = 'AVAILABLE';
      bed.currentAdmission = null;
    }

    const patient = db.patients.find((p) => p._id === admission.patient);
    if (patient) {
      patient.currentStatus = 'DISCHARGED';
    }

    appendAudit(db, {
      action: 'DISCHARGE_PATIENT',
      user,
      targetResource: 'Discharge',
      resourceId: discharge._id,
      details: { admissionNumber: admission.admissionNumber, dischargeCondition, billingStatus },
    });
    saveDb(db);

    return jsonResponse(200, {
      success: true,
      data: { discharge, admission, bed, patient },
      message: 'Patient discharged successfully. Bed released to AVAILABLE.',
    });
  }

  // ── Medical Records ────────────────────────────────────────────
  if (method === 'POST' && path === '/api/medical-records') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR']);
    if (forbidden) return forbidden;

    const { patientId, reasonForVisit, vitalSigns, symptoms, diagnosis, treatmentPlan, prescriptions, labRequests, doctorNotes } = body;
    if (!patientId || !reasonForVisit || !diagnosis) {
      return jsonResponse(400, { success: false, data: null, message: 'patientId, reasonForVisit, and diagnosis are required' });
    }
    const patient = db.patients.find((p) => p._id === patientId);
    if (!patient) return jsonResponse(404, { success: false, data: null, message: 'Patient not found' });

    const record = {
      _id: generateId('rec'),
      patient: patient._id,
      doctor: user._id,
      visitDate: new Date().toISOString(),
      reasonForVisit,
      vitalSigns: vitalSigns && Object.keys(vitalSigns).length > 0 ? vitalSigns : null,
      symptoms: Array.isArray(symptoms) ? symptoms : symptoms ? [symptoms] : [],
      diagnosis,
      treatmentPlan: treatmentPlan || '',
      prescriptions: Array.isArray(prescriptions) ? prescriptions : [],
      labRequests: Array.isArray(labRequests) ? labRequests : [],
      doctorNotes: doctorNotes || '',
    };

    db.medicalRecords.unshift(record);
    appendAudit(db, {
      action: 'CREATE_MEDICAL_RECORD',
      user,
      targetResource: 'MedicalRecord',
      resourceId: record._id,
      details: { patientId: patient.patientId, diagnosis },
    });
    saveDb(db);
    return jsonResponse(201, {
      success: true,
      data: { ...record, doctor: sanitizeUser(user) },
      message: 'Clinical encounter logged successfully',
    });
  }

  // ── Pharmacy ───────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/pharmacy/prescriptions') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'PHARMACIST', 'NURSE']);
    if (forbidden) return forbidden;

    const status = query.get('status');
    const patientId = query.get('patientId');
    let list = [...db.prescriptions];
    if (status && status !== 'ALL') list = list.filter((p) => p.status === status);
    if (patientId) list = list.filter((p) => p.patient === patientId);
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return jsonResponse(200, {
      success: true,
      data: list.map((rx) => populatePrescription(rx, db)),
      message: `Retrieved ${list.length} prescriptions`,
    });
  }

  if (method === 'POST' && path === '/api/pharmacy/prescriptions') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR']);
    if (forbidden) return forbidden;

    const { patientId, medicationName, dosage, frequency, duration, notes } = body;
    if (!patientId || !medicationName || !dosage || !frequency || !duration) {
      return jsonResponse(400, { success: false, data: null, message: 'Missing required prescription fields' });
    }
    const patient = db.patients.find((p) => p._id === patientId);
    if (!patient) return jsonResponse(404, { success: false, data: null, message: 'Patient not found' });

    const prescriptionNumber = generateSequentialCode(db, 'prescription', 'RX');
    const rx = {
      _id: generateId('rx'),
      prescriptionNumber,
      patient: patient._id,
      prescribingDoctor: user._id,
      medicationName,
      dosage,
      frequency,
      duration,
      notes: notes || '',
      status: 'PENDING',
      dispensedBy: null,
      dispensedAt: null,
      createdAt: new Date().toISOString(),
    };
    db.prescriptions.unshift(rx);
    appendAudit(db, {
      action: 'CREATE_PRESCRIPTION',
      user,
      targetResource: 'Prescription',
      resourceId: rx._id,
      details: { prescriptionNumber, medicationName, patientId: patient.patientId },
    });
    saveDb(db);
    return jsonResponse(201, {
      success: true,
      data: populatePrescription(rx, db),
      message: `Prescription ${prescriptionNumber} created successfully`,
    });
  }

  const rxStatusMatch = path.match(/^\/api\/pharmacy\/prescriptions\/([^/]+)\/status$/);
  if (method === 'PATCH' && rxStatusMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'PHARMACIST']);
    if (forbidden) return forbidden;
    const rx = db.prescriptions.find((r) => r._id === rxStatusMatch[1]);
    if (!rx) return jsonResponse(404, { success: false, data: null, message: 'Prescription record not found' });

    const previousStatus = rx.status;
    const newStatus = body.status || (previousStatus === 'PENDING' ? 'DISPENSED' : 'PENDING');
    rx.status = newStatus;
    if (newStatus === 'DISPENSED') {
      rx.dispensedBy = user._id;
      rx.dispensedAt = new Date().toISOString();
    } else {
      rx.dispensedBy = null;
      rx.dispensedAt = null;
    }

    appendAudit(db, {
      action: 'UPDATE_PRESCRIPTION_STATUS',
      user,
      targetResource: 'Prescription',
      resourceId: rx._id,
      details: { prescriptionNumber: rx.prescriptionNumber, previousStatus, newStatus },
    });
    saveDb(db);
    return jsonResponse(200, {
      success: true,
      data: populatePrescription(rx, db),
      message: `Prescription status updated to ${newStatus}`,
    });
  }

  // ── Billing ────────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/billing/invoices') {
    const forbidden = requireRoles(user, ['ADMIN', 'ACCOUNTANT']);
    if (forbidden) return forbidden;

    const status = query.get('status');
    const patientId = query.get('patientId');
    let list = [...db.invoices];
    if (status && status !== 'ALL') list = list.filter((i) => i.status === status);
    if (patientId) list = list.filter((i) => i.patient === patientId);
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return jsonResponse(200, {
      success: true,
      data: list.map((inv) => populateInvoice(inv, db)),
      message: `Retrieved ${list.length} invoices`,
    });
  }

  if (method === 'GET' && path === '/api/billing/summary') {
    const forbidden = requireRoles(user, ['ADMIN', 'ACCOUNTANT']);
    if (forbidden) return forbidden;

    const cleared = db.invoices.filter((i) => i.status === 'CLEARED');
    const pending = db.invoices.filter((i) => i.status === 'PENDING');
    return jsonResponse(200, {
      success: true,
      data: {
        totalInvoices: db.invoices.length,
        clearedCount: cleared.length,
        pendingCount: pending.length,
        totalRevenue: cleared.reduce((s, i) => s + (i.amount || 0), 0),
        pendingRevenue: pending.reduce((s, i) => s + (i.amount || 0), 0),
      },
      message: 'Billing summary retrieved',
    });
  }

  if (method === 'POST' && path === '/api/billing/invoices') {
    const forbidden = requireRoles(user, ['ADMIN', 'ACCOUNTANT']);
    if (forbidden) return forbidden;

    const { patientId, admissionId, encounterCategory, amount, notes } = body;
    if (!patientId || !encounterCategory || amount === undefined) {
      return jsonResponse(400, { success: false, data: null, message: 'Missing required invoice parameters' });
    }
    const patient = db.patients.find((p) => p._id === patientId);
    if (!patient) return jsonResponse(404, { success: false, data: null, message: 'Patient not found' });

    const invoiceNumber = generateSequentialCode(db, 'invoice', 'INV');
    const inv = {
      _id: generateId('inv'),
      invoiceNumber,
      patient: patient._id,
      admission: admissionId || null,
      encounterCategory,
      amount: Number(amount),
      status: 'PENDING',
      paymentMethod: null,
      paidAt: null,
      settledBy: null,
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };
    db.invoices.unshift(inv);
    appendAudit(db, {
      action: 'CREATE_INVOICE',
      user,
      targetResource: 'Invoice',
      resourceId: inv._id,
      details: { invoiceNumber, patientId: patient.patientId, amount: inv.amount },
    });
    saveDb(db);
    return jsonResponse(201, {
      success: true,
      data: populateInvoice(inv, db),
      message: `Invoice ${invoiceNumber} generated successfully`,
    });
  }

  const settleMatch = path.match(/^\/api\/billing\/invoices\/([^/]+)\/settle$/);
  if (method === 'PATCH' && settleMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'ACCOUNTANT']);
    if (forbidden) return forbidden;
    const inv = db.invoices.find((i) => i._id === settleMatch[1]);
    if (!inv) return jsonResponse(404, { success: false, data: null, message: 'Invoice record not found' });

    const previousStatus = inv.status;
    const newStatus = body.status || (previousStatus === 'PENDING' ? 'CLEARED' : 'PENDING');
    inv.status = newStatus;
    if (newStatus === 'CLEARED') {
      inv.paymentMethod = body.paymentMethod || 'CARD';
      inv.paidAt = new Date().toISOString();
      inv.settledBy = user._id;
    } else {
      inv.paymentMethod = null;
      inv.paidAt = null;
      inv.settledBy = null;
    }

    appendAudit(db, {
      action: 'SETTLE_INVOICE',
      user,
      targetResource: 'Invoice',
      resourceId: inv._id,
      details: { invoiceNumber: inv.invoiceNumber, previousStatus, newStatus, paymentMethod: inv.paymentMethod, amount: inv.amount },
    });
    saveDb(db);
    return jsonResponse(200, {
      success: true,
      data: populateInvoice(inv, db),
      message: `Invoice status updated to ${newStatus}`,
    });
  }

  // ── Lab ────────────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/lab/tests') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR', 'NURSE', 'LAB_STAFF']);
    if (forbidden) return forbidden;

    const status = query.get('status');
    const priority = query.get('priority');
    const patient = query.get('patient');
    let list = [...db.labTests];
    if (status && status !== 'ALL') list = list.filter((t) => t.status === status);
    if (priority && priority !== 'ALL') list = list.filter((t) => t.priority === priority);
    if (patient) list = list.filter((t) => t.patient === patient);
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return jsonResponse(200, {
      success: true,
      data: list.map((t) => populateLabTest(t, db)),
      message: `Retrieved ${list.length} lab test records`,
    });
  }

  if (method === 'POST' && path === '/api/lab/tests') {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR']);
    if (forbidden) return forbidden;

    const { patientId, testType, priority = 'ROUTINE', clinicalNotes = '' } = body;
    if (!patientId || !testType) {
      return jsonResponse(400, { success: false, data: null, message: 'Missing required fields: patientId, testType' });
    }

    const labRequestNumber = generateSequentialCode(db, 'lab', 'LAB');
    const test = {
      _id: generateId('lab'),
      labRequestNumber,
      patient: patientId,
      requestedBy: user._id,
      testType: testType.trim(),
      priority,
      clinicalNotes,
      status: 'PENDING',
      sampleCollectedAt: null,
      processedBy: null,
      resultSummary: '',
      resultNotes: '',
      reportedAt: null,
      createdAt: new Date().toISOString(),
    };
    db.labTests.unshift(test);
    appendAudit(db, {
      action: 'CREATE_LAB_REQUEST',
      user,
      targetResource: 'LabTest',
      resourceId: test._id,
      details: { labRequestNumber, testType, priority, patientId },
    });
    saveDb(db);
    return jsonResponse(201, {
      success: true,
      data: populateLabTest(test, db),
      message: `Lab test request ${labRequestNumber} created successfully`,
    });
  }

  const labResultMatch = path.match(/^\/api\/lab\/tests\/([^/]+)\/result$/);
  if (method === 'PATCH' && labResultMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'LAB_STAFF']);
    if (forbidden) return forbidden;
    const test = db.labTests.find((t) => t._id === labResultMatch[1]);
    if (!test) return jsonResponse(404, { success: false, data: null, message: 'Lab test not found' });
    if (test.status === 'CANCELLED') {
      return jsonResponse(400, { success: false, data: null, message: 'Cannot update a cancelled lab test' });
    }
    if (!body.resultSummary) {
      return jsonResponse(400, { success: false, data: null, message: 'Result summary is required to report lab findings' });
    }

    const nextStatus = body.status || 'COMPLETED';
    test.resultSummary = body.resultSummary;
    test.resultNotes = body.resultNotes || '';
    test.status = nextStatus;
    test.processedBy = user._id;
    if (!test.sampleCollectedAt) test.sampleCollectedAt = new Date().toISOString();
    if (nextStatus === 'COMPLETED') test.reportedAt = new Date().toISOString();

    appendAudit(db, {
      action: 'UPDATE_LAB_RESULT',
      user,
      targetResource: 'LabTest',
      resourceId: test._id,
      details: { labRequestNumber: test.labRequestNumber, status: nextStatus, processedBy: user._id },
    });
    saveDb(db);
    return jsonResponse(200, {
      success: true,
      data: populateLabTest(test, db),
      message: `Lab result recorded. Status: ${nextStatus}`,
    });
  }

  const labCancelMatch = path.match(/^\/api\/lab\/tests\/([^/]+)\/cancel$/);
  if (method === 'PATCH' && labCancelMatch) {
    const forbidden = requireRoles(user, ['ADMIN', 'DOCTOR']);
    if (forbidden) return forbidden;
    const test = db.labTests.find((t) => t._id === labCancelMatch[1]);
    if (!test) return jsonResponse(404, { success: false, data: null, message: 'Lab test not found' });
    if (test.status === 'COMPLETED') {
      return jsonResponse(400, { success: false, data: null, message: 'Cannot cancel an already completed lab test' });
    }
    test.status = 'CANCELLED';
    appendAudit(db, { action: 'CANCEL_LAB_TEST', user, targetResource: 'LabTest', resourceId: test._id, details: { labRequestNumber: test.labRequestNumber } });
    saveDb(db);
    return jsonResponse(200, { success: true, data: populateLabTest(test, db), message: `Lab test ${test.labRequestNumber} cancelled` });
  }

  // ── Audit Logs ─────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/audit-logs') {
    const forbidden = requireRoles(user, ['ADMIN']);
    if (forbidden) return forbidden;
    const actionFilter = query.get('action');
    let logs = [...db.auditLogs];
    if (actionFilter) logs = logs.filter((l) => l.action === actionFilter);
    logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return jsonResponse(200, { success: true, data: logs.slice(0, 200), message: `Retrieved ${logs.length} audit trail logs` });
  }

  // ── Offices ────────────────────────────────────────────────────
  if (method === 'GET' && path === '/api/offices') {
    return jsonResponse(200, {
      success: true,
      data: db.offices.filter((o) => o.isActive).sort((a, b) => a.name.localeCompare(b.name)),
      message: 'Offices retrieved successfully',
    });
  }

  if (method === 'POST' && path === '/api/offices') {
    const forbidden = requireRoles(user, ['ADMIN']);
    if (forbidden) return forbidden;
    const { name, type = 'DOCTOR', department, location = '', description = '' } = body;
    if (!name || !department) {
      return jsonResponse(400, { success: false, data: null, message: 'Office name, type, and department are required' });
    }
    const office = { _id: generateId('off'), name: name.trim(), type, department: department.trim(), location: location.trim(), description: description.trim(), isActive: true };
    db.offices.push(office);
    saveDb(db);
    return jsonResponse(201, { success: true, data: office, message: 'Office created successfully' });
  }

  const officeStaffMatch = path.match(/^\/api\/offices\/([^/]+)\/staff$/);
  if (method === 'GET' && officeStaffMatch) {
    const office = db.offices.find((o) => o._id === officeStaffMatch[1] && o.isActive);
    if (!office) return jsonResponse(404, { success: false, data: null, message: 'Office not found' });
    const staff = db.users.filter((u) => u.officeId === office._id && u.isActive).map(sanitizeUser);
    return jsonResponse(200, { success: true, data: { office, staff }, message: 'Office staff retrieved successfully' });
  }

  return jsonResponse(404, {
    success: false,
    data: null,
    message: `Local API route ${method} ${path} not found`,
  });
}

let installed = false;
let nativeFetch = null;

export function installLocalApi() {
  if (installed) return;
  nativeFetch = globalThis.fetch?.bind(globalThis);
  globalThis.fetch = async (input, options) => {
    const urlStr = typeof input === 'string' ? input : input?.url || '';
    let pathname = urlStr;
    try {
      pathname = new URL(urlStr, globalThis.location?.origin || 'http://localhost').pathname;
    } catch {
      // keep raw string
    }

    if (pathname.startsWith('/api/')) {
      return handleLocalApiRequest(input, options);
    }

    if (nativeFetch) {
      return nativeFetch(input, options);
    }
    throw new Error(`No fetch transport available for ${urlStr}`);
  };
  installed = true;
}
