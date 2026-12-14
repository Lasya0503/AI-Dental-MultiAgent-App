"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Assignment,
  assignPatient,
  listAdminUsers,
  listAssignments,
  revokeAssignment,
  User,
} from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function AssignmentsContent() {
  const [users, setUsers] = useState<User[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [doctorId, setDoctorId] = useState("");
  const [patientId, setPatientId] = useState("");

  async function load() {
    try {
      const [userResult, assignmentResult] = await Promise.all([listAdminUsers(), listAssignments()]);
      setUsers(userResult.data);
      setAssignments(assignmentResult.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load assignments");
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([listAdminUsers(), listAssignments()])
      .then(([userResult, assignmentResult]) => {
        if (active) {
          setUsers(userResult.data);
          setAssignments(assignmentResult.data);
        }
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : "Could not load assignments");
      });
    return () => { active = false; };
  }, []);

  const doctors = users.filter((user) => user.role === "doctor" && user.is_active);
  const patients = users.filter((user) => user.role === "patient" && user.is_active);

  async function createAssignment(event: FormEvent) {
    event.preventDefault();
    try {
      await assignPatient(Number(doctorId), Number(patientId));
      await load();
      toast.success("Patient assigned to doctor");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Assignment failed");
    }
  }

  async function revoke(id: number) {
    try {
      await revokeAssignment(id);
      await load();
      toast.success("Assignment revoked");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revoke assignment");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold text-teal-700">Administrator</p>
        <h1 className="mt-1 text-3xl font-bold">Doctor-patient assignments</h1>
        <form onSubmit={createAssignment} className="mt-7 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-sm font-semibold">Approved doctor<select required value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal"><option value="">Select doctor</option>{doctors.map((user) => <option key={user.id} value={user.id}>{user.full_name}</option>)}</select></label>
          <label className="text-sm font-semibold">Patient<select required value={patientId} onChange={(e) => setPatientId(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal"><option value="">Select patient</option>{patients.map((user) => <option key={user.id} value={user.id}>{user.full_name} · {user.email}</option>)}</select></label>
          <button className="h-11 rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white">Assign patient</button>
        </form>
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold">Current and revoked assignments</h2>
          {assignments.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No assignments.</p> : <div className="mt-4 space-y-2">{assignments.map((item) => <div key={item.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm"><span>Doctor #{item.doctor_id} → Patient #{item.patient_id} · {item.status}</span>{item.status === "active" && <button type="button" onClick={() => revoke(item.id)} className="rounded-md bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Revoke</button>}</div>)}</div>}
        </section>
      </div>
    </main>
  );
}

export default function AdminAssignmentsPage() {
  return <WorkspaceShell role="admin"><AssignmentsContent /></WorkspaceShell>;
}
