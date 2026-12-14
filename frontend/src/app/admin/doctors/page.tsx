"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { approveDoctor, DoctorApplication, listPendingDoctors } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function DoctorApprovals() {
  const [applications, setApplications] = useState<DoctorApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listPendingDoctors()
      .then((result) => {
        if (active) setApplications(result.data);
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : "Could not load applications");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function approve(userId: number) {
    try {
      await approveDoctor(userId);
      setApplications((items) => items.filter((item) => item.user_id !== userId));
      toast.success("Doctor account approved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Approval failed");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold text-teal-700">Administrator</p>
        <h1 className="mt-1 text-3xl font-bold">Doctor applications</h1>
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6">
          {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading applications...</p> : applications.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No pending applications.</p> : <div className="space-y-3">{applications.map((application) => <article key={application.user_id} className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">{application.full_name}</h2><p className="text-sm text-slate-500">{application.email}</p><p className="mt-2 text-sm">Registration: {application.registration_number} · {application.specialization}</p></div><button type="button" onClick={() => approve(application.user_id)} className="h-10 rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white">Approve doctor</button></article>)}</div>}
        </section>
      </div>
    </main>
  );
}

export default function AdminDoctorsPage() {
  return <WorkspaceShell role="admin"><DoctorApprovals /></WorkspaceShell>;
}
