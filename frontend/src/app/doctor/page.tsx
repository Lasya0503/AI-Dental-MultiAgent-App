"use client";

import { useEffect, useState } from "react";
import { Search, Users, ClipboardCheck, Activity } from "lucide-react";
import { toast } from "sonner";
import { Assessment, listDoctorAssessments, listDoctorPatients } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

export default function DoctorDashboard() {
  return <WorkspaceShell role="doctor"><DoctorDashboardContent /></WorkspaceShell>;
}

function DoctorDashboardContent() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [patientCount, setPatientCount] = useState(0);
  useEffect(() => {
    Promise.all([listDoctorAssessments(), listDoctorPatients()])
      .then(([reviewQueue, patients]) => {
        setAssessments(reviewQueue.data);
        setPatientCount(patients.data.length);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : "Could not load review queue"));
  }, []);
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div><p className="text-sm font-semibold text-blue-700">Clinician workspace</p><h1 className="mt-1 text-3xl font-bold">Review queue</h1></div>
          <button className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold"><Search className="size-4" /> Search patients</button>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[["Assigned patients", String(patientCount), Users], ["Pending review", String(assessments.filter((item) => item.status !== "reviewed").length), ClipboardCheck], ["AI module status", "Integration pending", Activity]].map(([label, value, Icon]) => (
            <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-600">{String(label)}</span><Icon className="size-5 text-slate-400" /></div>
              <p className="mt-3 text-2xl font-bold">{String(value)}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold">Assigned patient assessments</h2>
        {assessments.length === 0 ? <div className="mt-6 rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">No assigned assessments are available.</div> : <div className="mt-6 space-y-2">{assessments.map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm">Assessment #{item.id} · {item.assessment_type}</div>)}</div>}
        </div>
      </div>
    </main>
  );
}
