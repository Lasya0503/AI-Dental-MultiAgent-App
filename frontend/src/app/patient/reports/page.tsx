"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { ClinicalReport, getReports } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function ReportsContent() {
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  useEffect(() => {
    getReports().then((result) => setReports(result.data))
      .catch((error) => toast.error(error instanceof Error ? error.message : "Could not load reports"));
  }, []);
  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold text-teal-700">Patient record</p>
        <h1 className="mt-1 text-3xl font-bold">Reports</h1>
        <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-6">
          {reports.length === 0 ? <div className="flex flex-col items-center py-12 text-center"><FileText className="size-8 text-slate-400" /><p className="mt-3 font-semibold">No clinician-reviewed reports</p><p className="mt-1 text-sm text-slate-500">Reports will be listed here after a clinician creates one.</p></div> : reports.map((report) => <article key={report.id} className="border-b border-slate-100 py-4 last:border-0"><h2 className="font-semibold">{report.title}</h2><p className="mt-1 text-sm text-slate-500">Status: {report.report_status} · {new Date(report.created_at).toLocaleDateString()}</p></article>)}
        </div>
      </div>
    </main>
  );
}

export default function PatientReportsPage() {
  return <WorkspaceShell role="patient"><ReportsContent /></WorkspaceShell>;
}
