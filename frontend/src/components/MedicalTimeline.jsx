import React from 'react';
import { Calendar, User, Activity, Pill, FlaskConical, FileText } from 'lucide-react';

export default function MedicalTimeline({ records, onAddRecord }) {
  if (!records || records.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        <Activity className="mx-auto h-8 w-8 text-slate-300 mb-2" />
        <p className="text-sm font-semibold text-slate-700">No Clinical Encounters Recorded</p>
        <p className="text-xs text-slate-400 mt-1">This patient has no recorded consultations yet.</p>
        {onAddRecord && (
          <button
            onClick={onAddRecord}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Log Clinical Encounter
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Clinical History & Encounter Timeline</h3>
        {onAddRecord && (
          <button
            onClick={onAddRecord}
            className="rounded-lg bg-blue-50 text-blue-600 border border-blue-200 px-3 py-1.5 text-xs font-bold hover:bg-blue-100"
          >
            + Log New Visit
          </button>
        )}
      </div>

      <div className="relative border-l-2 border-blue-200 ml-4 space-y-8 pl-6">
        {records.map((rec) => {
          const dateStr = new Date(rec.visitDate).toLocaleDateString('en-NG', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div key={rec._id} className="relative group">
              {/* Timeline Bullet */}
              <div className="absolute -left-[31px] top-1.5 h-4 w-4 rounded-full bg-blue-600 border-4 border-white shadow-sm"></div>

              {/* Encounter Card */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{rec.reasonForVisit}</h4>
                    <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      <span>{dateStr}</span>
                      <span>•</span>
                      <User className="h-3 w-3 text-slate-400" />
                      <span className="font-semibold text-slate-700">
                        {rec.doctor?.fullName || 'Attending Physician'} ({rec.doctor?.department || 'Clinical'})
                      </span>
                    </p>
                  </div>
                  <span className="inline-block rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-bold text-blue-700">
                    {rec.diagnosis}
                  </span>
                </div>

                {/* Vitals Ribbon */}
                {rec.vitalSigns && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-lg bg-slate-50 p-2.5 border border-slate-100 text-[11px]">
                    <div>
                      <span className="text-slate-400 block text-[10px]">TEMP</span>
                      <span className="font-bold text-slate-800">{rec.vitalSigns.temperature}°C</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">BLOOD PRESSURE</span>
                      <span className="font-bold text-slate-800">{rec.vitalSigns.bloodPressure}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">PULSE</span>
                      <span className="font-bold text-slate-800">{rec.vitalSigns.pulseRate} bpm</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">RESP RATE</span>
                      <span className="font-bold text-slate-800">{rec.vitalSigns.respiratoryRate}/min</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">SPO2</span>
                      <span className="font-bold text-emerald-600">{rec.vitalSigns.oxygenSaturation}%</span>
                    </div>
                  </div>
                )}

                {/* Symptoms */}
                {rec.symptoms && rec.symptoms.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Symptoms: </span>
                    <div className="inline-flex flex-wrap gap-1 mt-1">
                      {rec.symptoms.map((s, idx) => (
                        <span key={idx} className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-xs">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Treatment & Doctor Notes */}
                {rec.treatmentPlan && (
                  <div className="text-xs text-slate-700 bg-blue-50/40 p-2.5 rounded-lg border border-blue-100/60">
                    <span className="font-bold text-blue-900 block mb-0.5">Treatment Plan:</span>
                    <p>{rec.treatmentPlan}</p>
                  </div>
                )}

                {/* Prescriptions */}
                {rec.prescriptions && rec.prescriptions.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
                      <Pill className="h-3 w-3 text-blue-600" />
                      Prescriptions:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {rec.prescriptions.map((rx, idx) => (
                        <div key={idx} className="rounded-lg border border-slate-200 p-2 text-xs bg-white">
                          <p className="font-bold text-slate-800">{rx.medicineName}</p>
                          <p className="text-[11px] text-slate-500">
                            {rx.dosage} • {rx.frequency} • {rx.duration}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
