import crypto from 'crypto';
import bcrypt from 'bcryptjs';

function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

function matchesFilter(doc, filter = {}) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, val] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(val)) {
      const matchAny = val.some(subFilter => matchesFilter(doc, subFilter));
      if (!matchAny) return false;
      continue;
    }

    const docVal = doc[key];

    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if (val.$regex) {
        const regex = new RegExp(val.$regex, val.$options || 'i');
        if (!regex.test(String(docVal || ''))) return false;
        continue;
      }
      if (val.$gte !== undefined || val.$lte !== undefined) {
        const dTime = new Date(docVal).getTime();
        if (val.$gte !== undefined && dTime < new Date(val.$gte).getTime()) return false;
        if (val.$lte !== undefined && dTime > new Date(val.$lte).getTime()) return false;
        continue;
      }
    }

    if (String(docVal) !== String(val)) {
      return false;
    }
  }
  return true;
}

function applyUpdate(doc, update = {}) {
  for (const [key, val] of Object.entries(update)) {
    if (key === '$inc' && typeof val === 'object') {
      for (const [incKey, incAmt] of Object.entries(val)) {
        doc[incKey] = (doc[incKey] || 0) + incAmt;
      }
      continue;
    }
    if (key === '$set' && typeof val === 'object') {
      Object.assign(doc, val);
      continue;
    }
    doc[key] = val;
  }
  doc.updatedAt = new Date();
  return doc;
}

class MemoryCollection {
  constructor(name) {
    this.name = name;
    this.items = new Map();
  }

  createDoc(data) {
    const id = data._id ? String(data._id) : generateId();
    const now = new Date();
    const doc = {
      _id: id,
      ...data,
      createdAt: data.createdAt || now,
      updatedAt: data.updatedAt || now,
    };

    if (this.name === 'User') {
      doc.comparePassword = async function(pw) {
        return bcrypt.compare(pw, doc.passwordHash);
      };
      doc.toJSON = function() {
        const clone = { ...doc };
        delete clone.passwordHash;
        delete clone.comparePassword;
        delete clone.toJSON;
        delete clone.save;
        return clone;
      };
    }

    const self = this;
    doc.save = async function() {
      self.items.set(doc._id, doc);
      return doc;
    };

    return doc;
  }

  async create(data) {
    if (Array.isArray(data)) {
      return data.map(d => {
        const doc = this.createDoc(d);
        this.items.set(doc._id, doc);
        return doc;
      });
    }
    const doc = this.createDoc(data);
    this.items.set(doc._id, doc);
    return doc;
  }

  find(filter = {}) {
    let results = Array.from(this.items.values()).filter(d => matchesFilter(d, filter));

    const queryObj = {
      _results: results,
      sort(sortObj) {
        const [field, order] = Object.entries(sortObj)[0] || ['createdAt', -1];
        queryObj._results.sort((a, b) => {
          if (a[field] > b[field]) return order === 1 ? 1 : -1;
          if (a[field] < b[field]) return order === 1 ? -1 : 1;
          return 0;
        });
        return queryObj;
      },
      skip(count) {
        queryObj._results = queryObj._results.slice(count);
        return queryObj;
      },
      limit(count) {
        queryObj._results = queryObj._results.slice(0, count);
        return queryObj;
      },
      select() {
        return queryObj;
      },
      session() {
        return queryObj;
      },
      lean() {
        return queryObj;
      },
      exec() {
        return Promise.resolve(queryObj._results);
      },
      populate(fields) {
        queryObj._results = queryObj._results.map(doc => populateDoc(doc, fields));
        return queryObj;
      },
      then(resolve, reject) {
        return Promise.resolve(queryObj._results).then(resolve, reject);
      },
    };
    return queryObj;
  }

  findOne(filter = {}) {
    const self = this;
    const queryObj = {
      _filter: filter,
      session() {
        return queryObj;
      },
      select() {
        return queryObj;
      },
      lean() {
        return queryObj;
      },
      exec() {
        const found = Array.from(self.items.values()).find(d => matchesFilter(d, filter));
        const res = found ? (queryObj._fields ? populateDoc(found, queryObj._fields) : found) : null;
        return Promise.resolve(res);
      },
      populate(fields) {
        queryObj._fields = fields;
        return queryObj;
      },
      sort() {
        return queryObj;
      },
      then(resolve, reject) {
        const found = Array.from(self.items.values()).find(d => matchesFilter(d, filter));
        const res = found ? (queryObj._fields ? populateDoc(found, queryObj._fields) : found) : null;
        return Promise.resolve(res).then(resolve, reject);
      },
    };
    return queryObj;
  }

  findById(id) {
    const self = this;
    const queryObj = {
      _id: String(id),
      session() {
        return queryObj;
      },
      select() {
        return queryObj;
      },
      lean() {
        return queryObj;
      },
      exec() {
        const found = self.items.get(queryObj._id) || null;
        const res = found && queryObj._fields ? populateDoc(found, queryObj._fields) : found;
        return Promise.resolve(res);
      },
      populate(fields) {
        queryObj._fields = fields;
        return queryObj;
      },
      then(resolve, reject) {
        const found = self.items.get(queryObj._id) || null;
        const res = found && queryObj._fields ? populateDoc(found, queryObj._fields) : found;
        return Promise.resolve(res).then(resolve, reject);
      },
    };
    return queryObj;
  }

  async findOneAndUpdate(filter, update, options = {}) {
    const doc = Array.from(this.items.values()).find(d => matchesFilter(d, filter));
    if (!doc) return null;
    applyUpdate(doc, update);
    this.items.set(doc._id, doc);
    return doc;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    const key = String(id);
    let doc = this.items.get(key);
    if (!doc && options.upsert) {
      doc = this.createDoc({ _id: key });
      this.items.set(key, doc);
    }
    if (!doc) return null;
    applyUpdate(doc, update);
    this.items.set(doc._id, doc);
    return doc;
  }

  async countDocuments(filter = {}) {
    return Array.from(this.items.values()).filter(d => matchesFilter(d, filter)).length;
  }

  async deleteMany(filter = {}) {
    if (!filter || Object.keys(filter).length === 0) {
      this.items.clear();
      return { deletedCount: 0 };
    }
    let count = 0;
    for (const [id, doc] of this.items.entries()) {
      if (matchesFilter(doc, filter)) {
        this.items.delete(id);
        count++;
      }
    }
    return { deletedCount: count };
  }

  async aggregate(pipeline) {
    if (this.name === 'Bed') {
      const summaryMap = {};
      for (const bed of this.items.values()) {
        const key = bed.ward + '_' + bed.status;
        if (!summaryMap[key]) {
          summaryMap[key] = { _id: { ward: bed.ward, status: bed.status }, count: 0 };
        }
        summaryMap[key].count++;
      }
      return Object.values(summaryMap);
    }
    return [];
  }
}

export const memoryDB = {
  User: new MemoryCollection('User'),
  Office: new MemoryCollection('Office'),
  Patient: new MemoryCollection('Patient'),
  Bed: new MemoryCollection('Bed'),
  Admission: new MemoryCollection('Admission'),
  Discharge: new MemoryCollection('Discharge'),
  MedicalRecord: new MemoryCollection('MedicalRecord'),
  AuditLog: new MemoryCollection('AuditLog'),
  Counter: new MemoryCollection('Counter'),
  Prescription: new MemoryCollection('Prescription'),
  Invoice: new MemoryCollection('Invoice'),
  LabTest: new MemoryCollection('LabTest'),
};

function populateDoc(rawDoc, fields) {
  if (!rawDoc) return null;
  const doc = { ...rawDoc };
  const str = typeof fields === 'string' ? fields : (fields?.path || '');

  if (str.includes('bed') && doc.bed) {
    doc.bed = memoryDB.Bed.items.get(String(doc.bed)) || doc.bed;
  }
  if (str.includes('patient') && doc.patient) {
    doc.patient = memoryDB.Patient.items.get(String(doc.patient)) || doc.patient;
  }
  if (str.includes('attendingDoctor') && doc.attendingDoctor) {
    doc.attendingDoctor = memoryDB.User.items.get(String(doc.attendingDoctor)) || doc.attendingDoctor;
  }
  if (str.includes('attendingNurse') && doc.attendingNurse) {
    doc.attendingNurse = memoryDB.User.items.get(String(doc.attendingNurse)) || doc.attendingNurse;
  }
  if (str.includes('prescribingDoctor') && doc.prescribingDoctor) {
    doc.prescribingDoctor = memoryDB.User.items.get(String(doc.prescribingDoctor)) || doc.prescribingDoctor;
  }
  if (str.includes('dispensedBy') && doc.dispensedBy) {
    doc.dispensedBy = memoryDB.User.items.get(String(doc.dispensedBy)) || doc.dispensedBy;
  }
  if (str.includes('settledBy') && doc.settledBy) {
    doc.settledBy = memoryDB.User.items.get(String(doc.settledBy)) || doc.settledBy;
  }
  if (str.includes('requestedBy') && doc.requestedBy) {
    doc.requestedBy = memoryDB.User.items.get(String(doc.requestedBy)) || doc.requestedBy;
  }
  if (str.includes('processedBy') && doc.processedBy) {
    doc.processedBy = memoryDB.User.items.get(String(doc.processedBy)) || doc.processedBy;
  }
  if (str.includes('currentAdmission') && doc.currentAdmission) {
    const adm = memoryDB.Admission.items.get(String(doc.currentAdmission));
    if (adm) {
      doc.currentAdmission = {
        ...adm,
        patient: memoryDB.Patient.items.get(String(adm.patient)) || adm.patient,
        attendingDoctor: memoryDB.User.items.get(String(adm.attendingDoctor)) || adm.attendingDoctor,
      };
    }
  }
  if (str.includes('doctor') && doc.doctor) {
    doc.doctor = memoryDB.User.items.get(String(doc.doctor)) || doc.doctor;
  }
  return doc;
}
