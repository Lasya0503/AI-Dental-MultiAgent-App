"use client";

import { FormEvent, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import {
  getPatientMedicalHistory,
  getPatientRecord,
  listDoctorPatients,
  MedicalHistory,
  User,
} from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function DoctorPatientsContent() {
  const [patients, setPatients] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<User | null>(null);
  const [history, setHistory] = useState<MedicalHistory | null>(null);
  const [loading, setLoading] = useState(false);

  async function searchPatients(event?: FormEvent) {
    event?.preventDefault();
    setLoading(true);
    try {
      const result = await listDoctorPatients(search);
      setPatients(result.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load assigned patients");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listDoctorPatients()
      .then((result) => {
        if (active) setPatients(result.data);
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : "Could not load assigned patients");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function selectPatient(patient: User) {
    try {
      const [profile, medicalHistory] = await Promise.all([
        getPatientRecord(patient.id),
        getPatientMedicalHistory(patient.id),
      ]);
      setSelected(profile.data.user);
      setHistory(medicalHistory.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Patient record could not be opened");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold text-blue-700">Clinician workspace</p>
        <h1 className="mt-1 text-3xl font-bold">Assigned patients</h1>
        <div className="mt-7 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <form onSubmit={searchPatients} className="flex gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search assigned patients" className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm" />
              <button className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white"><Search className="size-4" /> Search</button>
            </form>
            <div className="mt-4 space-y-2">
              {loading ? <p className="py-6 text-center text-sm text-slate-500">Loading...</p> : patients.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No assigned patients.</p> : patients.map((patient) => <button key={patient.id} type="button" onClick={() => selectPatient(patient)} className={`w-full rounded-lg border p-3 text-left ${selected?.id === patient.id ? "border-blue-300 bg-blue-50" : "border-slate-100 hover:bg-slate-50"}`}><span className="block text-sm font-semibold">{patient.full_name}</span><span className="text-xs text-slate-500">{patient.email}</span></button>)}
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            {!selected ? <p className="py-12 text-center text-sm text-slate-500">Select an assigned patient to view authorized records.</p> : <>
              <h2 className="text-xl font-bold">{selected.full_name}</h2><p className="mt-1 text-sm text-slate-500">{selected.email}</p>
              <h3 className="mt-6 font-semibold">Medical history</h3>
              {!history ? <p className="mt-2 text-sm text-slate-500">No medical history has been recorded.</p> : <dl className="mt-3 space-y-3">{[["Allergies", history.allergies], ["Medications", history.medications], ["Conditions", history.conditions], ["Dental history", history.dental_history]].map(([label, value]) => <div key={String(label)}><dt className="text-xs font-semibold uppercase text-slate-500">{String(label)}</dt><dd className="mt-1 whitespace-pre-wrap text-sm">{value || "Not recorded"}</dd></div>)}</dl>}
            </>}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function DoctorPatientsPage() {
  return <WorkspaceShell role="doctor"><DoctorPatientsContent /></WorkspaceShell>;
}
