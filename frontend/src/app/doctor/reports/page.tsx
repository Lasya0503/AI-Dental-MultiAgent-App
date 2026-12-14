"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ClinicalReport,
  createClinicalReport,
  getReports,
  listDoctorPatients,
  User,
} from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function DoctorReportsContent() {
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [patients, setPatients] = useState<User[]>([]);
  const [patientId, setPatientId] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  async function load() {
    try {
      const [reportResult, patientResult] = await Promise.all([getReports(), listDoctorPatients()]);
      setReports(reportResult.data);
      setPatients(patientResult.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load reports");
    }
  }
  useEffect(() => {
    let active = true;
    Promise.all([getReports(), listDoctorPatients()])
      .then(([reportResult, patientResult]) => {
        if (active) {
          setReports(reportResult.data);
          setPatients(patientResult.data);
        }
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : "Could not load reports");
      });
    return () => { active = false; };
  }, []);
  async function create(event: FormEvent) {
    event.preventDefault();
    try {
      await createClinicalReport({
        patient_id: Number(patientId),
        title,
        content: { clinician_report: content },
      });
      setTitle("");
      setContent("");
      await load();
      toast.success("Draft report created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Report could not be created");
    }
  }
  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold text-blue-700">Clinician workspace</p>
        <h1 className="mt-1 text-3xl font-bold">Clinical reports</h1>
        <p className="mt-2 text-sm text-slate-600">Reports are clinician-authored drafts; no AI-generated results are included.</p>
        <form onSubmit={create} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold">Create report draft</h2>
          <label className="block text-sm font-semibold">Assigned patient<select required value={patientId} onChange={(e) => setPatientId(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal"><option value="">Select patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.full_name}</option>)}</select></label>
          <label className="block text-sm font-semibold">Report title<input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
          <label className="block text-sm font-semibold">Clinician-authored content<textarea required maxLength={10000} rows={5} value={content} onChange={(e) => setContent(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" /></label>
          <button className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white">Save draft</button>
        </form>
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><h2 className="font-bold">Existing reports</h2>{reports.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No reports.</p> : reports.map((report) => <div key={report.id} className="border-b border-slate-100 py-3 last:border-0"><p className="font-semibold">{report.title}</p><p className="text-xs text-slate-500">Patient #{report.patient_id} · {report.report_status}</p></div>)}</section>
      </div>
    </main>
  );
}

export default function DoctorReportsPage() {
  return <WorkspaceShell role="doctor"><DoctorReportsContent /></WorkspaceShell>;
}
