"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  MessageCircleMore,
  ScanLine,
  Activity,
  FileText,
  UserRound,
} from "lucide-react";
import { Assessment, dentalHistory, oralScreeningHistory } from "@/lib/api";
import { ClinicalReport, getPatientProfile, getReports } from "@/lib/api";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/workspace-shell";

const actions = [
  { title: "Dental Analysis", description: "Upload or capture a dental image", href: "/patient/dental", icon: ScanLine, color: "bg-teal-50 text-teal-700" },
  { title: "AI Consultation", description: "Continue a consultation session", href: "/patient/consultation", icon: MessageCircleMore, color: "bg-blue-50 text-blue-700" },
  { title: "Oral Screening", description: "Prepare a mucosal screening case", href: "/patient/screening", icon: Activity, color: "bg-amber-50 text-amber-700" },
];

export default function PatientDashboard() {
  return <WorkspaceShell role="patient"><PatientDashboardContent /></WorkspaceShell>;
}

function PatientDashboardContent() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [fullName, setFullName] = useState("");

  useEffect(() => {
    Promise.all([dentalHistory(), oralScreeningHistory(), getPatientProfile(), getReports()])
      .then(([dental, oral, profile, patientReports]) => {
        setAssessments([...dental.data, ...oral.data]);
        setFullName(profile.data.user.full_name);
        setReports(patientReports.data);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : "Could not load dashboard data"));
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-teal-700">Patient workspace</p>
            <h1 className="mt-1 text-3xl font-bold">Good to see you{fullName ? `, ${fullName}` : ""}</h1>
          </div>
          <div className="flex size-11 items-center justify-center rounded-full bg-slate-900 text-white">
            <UserRound className="size-5" />
          </div>
        </div>
        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.title} href={action.href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className={`flex size-11 items-center justify-center rounded-xl ${action.color}`}><Icon className="size-5" /></div>
                <h2 className="mt-5 font-bold">{action.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{action.description}</p>
              </Link>
            );
          })}
        </section>
        <section className="mt-6 grid gap-5 lg:grid-cols-[1fr_0.38fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-bold">Recent activity</h2>
            <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-slate-300 py-10 text-center">
              <ClipboardList className="size-8 text-slate-400" />
              <p className="mt-3 font-semibold">{assessments.length === 0 ? "No assessments yet" : `${assessments.length} assessment(s)`}</p>
              <p className="mt-1 text-sm text-slate-500">{assessments.length === 0 ? "Your dental and screening history will appear here." : "Open a module to review its latest preparation status."}</p>
            </div>
          </div>
          <aside className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-bold">Reports</h2>
            <div className="mt-5 flex gap-3 rounded-xl bg-slate-50 p-4">
              <FileText className="size-5 text-slate-400" />
              <div><p className="text-sm font-semibold">{reports.length ? `${reports.length} report(s)` : "No reports"}</p><p className="text-xs text-slate-500">{reports.length ? reports[0].title : "Nothing to review"}</p></div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
