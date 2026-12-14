"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { getMedicalHistory, updateMedicalHistory } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function MedicalHistoryContent() {
  const [fields, setFields] = useState({
    allergies: "",
    medications: "",
    conditions: "",
    dental_history: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMedicalHistory().then(({ data }) => {
      if (!data) return;
      setFields({
        allergies: data.allergies ?? "",
        medications: data.medications ?? "",
        conditions: data.conditions ?? "",
        dental_history: data.dental_history ?? "",
      });
    }).catch((error) => toast.error(error instanceof Error ? error.message : "Could not load history"));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateMedicalHistory(fields);
      toast.success("Medical history saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "History could not be saved");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold text-teal-700">Patient record</p>
        <h1 className="mt-1 text-3xl font-bold">Medical history</h1>
        <p className="mt-2 text-sm text-slate-600">Information you save is visible only to you, administrators, and clinicians assigned to your care.</p>
        <form onSubmit={save} className="mt-7 space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          {([
            ["allergies", "Allergies"],
            ["medications", "Current medications"],
            ["conditions", "Relevant medical conditions"],
            ["dental_history", "Dental history"],
          ] as const).map(([field, label]) => (
            <label key={field} className="block text-sm font-semibold">{label}
              <textarea maxLength={5000} rows={3} value={fields[field]} onChange={(event) => setFields((current) => ({ ...current, [field]: event.target.value }))} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" />
            </label>
          ))}
          <button disabled={saving} className="h-10 rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save medical history"}</button>
        </form>
      </div>
    </main>
  );
}

export default function MedicalHistoryPage() {
  return <WorkspaceShell role="patient"><MedicalHistoryContent /></WorkspaceShell>;
}
