"use client";

import { useEffect, useState } from "react";
import { Activity, Database, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { Assessment, User, getSystemStatus, listAdminAssessments, listAdminUsers, setUserActive } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

export default function AdminDashboard() {
  return <WorkspaceShell role="admin"><AdminDashboardContent /></WorkspaceShell>;
}

function AdminDashboardContent() {
  const [users, setUsers] = useState<User[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [serviceStatus, setServiceStatus] = useState({ database: "Checking", backend: "Checking", modules: "Checking" });

  useEffect(() => {
    Promise.all([listAdminUsers(), listAdminAssessments()])
      .then(([userResult, assessmentResult]) => {
        setUsers(userResult.data);
        setAssessments(assessmentResult.data);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : "Could not load administration"));
    getSystemStatus()
      .then(([backend, database, modules]) => setServiceStatus({
        backend: backend.status,
        database: database.status,
        modules: `${modules.data.filter((module) => module.available).length}/${modules.data.length} available`,
      }))
      .catch(() => setServiceStatus({ backend: "Unavailable", database: "Unavailable", modules: "Unavailable" }));
  }, []);

  async function toggle(user: User) {
    try {
      const result = await setUserActive(user.id, !user.is_active);
      setUsers((items) => items.map((item) => item.id === user.id ? result.data : item));
      toast.success("Account status updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold text-teal-700">Administration</p>
        <h1 className="mt-1 text-3xl font-bold">System overview</h1>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {[["Users", String(users.length), Users], ["Database", serviceStatus.database, Database], ["Backend", serviceStatus.backend, Activity], ["AI modules", serviceStatus.modules, ShieldCheck]].map(([label, value, Icon]) => (
            <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm text-slate-600">{String(label)}</span><Icon className="size-5 text-slate-400" /></div><p className="mt-3 text-lg font-bold">{String(value)}</p></div>
          ))}
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_0.55fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-bold">User management</h2>
            <div className="mt-5 space-y-2">{users.map((user) => <div key={user.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold">{user.full_name}</p><p className="text-xs text-slate-500">{user.email} · {user.role}</p></div><button type="button" onClick={() => toggle(user)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${user.is_active ? "bg-red-50 text-red-700" : "bg-teal-50 text-teal-700"}`}>{user.is_active ? "Deactivate" : "Activate"}</button></div>)}</div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-bold">Assessment activity</h2>
            {assessments.length === 0 ? <p className="mt-5 rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">No assessments</p> : <div className="mt-5 space-y-2">{assessments.map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm"><p className="font-semibold">Assessment #{item.id}</p><p className="mt-1 text-xs text-slate-500">{item.assessment_type} · {item.status}</p></div>)}</div>}
          </section>
        </div>
      </div>
    </main>
  );
}
