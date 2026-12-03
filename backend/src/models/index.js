import { isMemoryMode } from '../config/db.js';
import { memoryDB } from '../config/memoryStore.js';
import { User as MongooseUser } from './User.js';
import { Office as MongooseOffice } from './Office.js';
import { Patient as MongoosePatient } from './Patient.js';
import { Bed as MongooseBed } from './Bed.js';
import { Admission as MongooseAdmission } from './Admission.js';
import { Discharge as MongooseDischarge } from './Discharge.js';
import { MedicalRecord as MongooseMedicalRecord } from './MedicalRecord.js';
import { AuditLog as MongooseAuditLog } from './AuditLog.js';
import { Counter as MongooseCounter } from './Counter.js';
import { Prescription as MongoosePrescription } from './Prescription.js';
import { Invoice as MongooseInvoice } from './Invoice.js';
import { LabTest as MongooseLabTest } from './LabTest.js';

function createModelProxy(name, mongooseModel) {
  const handler = {
    get(target, prop) {
      if (isMemoryMode()) {
        const memCol = memoryDB[name];
        if (prop in memCol) {
          return typeof memCol[prop] === 'function' ? memCol[prop].bind(memCol) : memCol[prop];
        }
      }
      return target[prop];
    },
    construct(target, args) {
      if (isMemoryMode()) {
        return memoryDB[name].createDoc(args[0] || {});
      }
      return new target(...args);
    }
  };

  return new Proxy(mongooseModel, handler);
}

export const User = createModelProxy('User', MongooseUser);
export const Office = createModelProxy('Office', MongooseOffice);
export const Patient = createModelProxy('Patient', MongoosePatient);
export const Bed = createModelProxy('Bed', MongooseBed);
export const Admission = createModelProxy('Admission', MongooseAdmission);
export const Discharge = createModelProxy('Discharge', MongooseDischarge);
export const MedicalRecord = createModelProxy('MedicalRecord', MongooseMedicalRecord);
export const AuditLog = createModelProxy('AuditLog', MongooseAuditLog);
export const Counter = createModelProxy('Counter', MongooseCounter);
export const Prescription = createModelProxy('Prescription', MongoosePrescription);
export const Invoice = createModelProxy('Invoice', MongooseInvoice);
export const LabTest = createModelProxy('LabTest', MongooseLabTest);
