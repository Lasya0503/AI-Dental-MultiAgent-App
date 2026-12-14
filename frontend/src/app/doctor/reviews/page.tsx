"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Assessment,
  getDentalImageUrl,
  getOralScreeningImageUrl,
  listDoctorAssessments,
  submitClinicalReview,
} from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function ReviewsContent() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [observations, setObservations] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = assessments.find((assessment) => assessment.id === Number(selectedId));
  useEffect(() => {
    listDoctorAssessments().then((result) => setAssessments(result.data))
      .catch((error) => toast.error(error instanceof Error ? error.message : "Could not load assessments"));
  }, []);

  async function saveReview(event: FormEvent) {
    event.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    try {
      await submitClinicalReview(Number(selectedId), {
        findings: observations.trim() ? { clinician_observations: observations.trim() } : {},
        doctor_notes: notes,
      });
      toast.success("Clinician review saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Review could not be saved");
    } finally {
      setSaving(false);
    }
  }
  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold text-blue-700">Clinician workspace</p>
        <h1 className="mt-1 text-3xl font-bold">Assessment review</h1>
        <form onSubmit={saveReview} className="mt-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <label className="block text-sm font-semibold">Assigned assessment<select required value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal"><option value="">Select assessment</option>{assessments.map((assessment) => <option key={assessment.id} value={assessment.id}>#{assessment.id} · {assessment.assessment_type} · Patient #{assessment.patient_id}</option>)}</select></label>
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">AI model integration pending. The workspace shows no automated findings or diagnosis. Enter clinician-authored observations only.</div>
          {selected && <div><h2 className="text-sm font-semibold">Authorized patient image</h2><a href={selected.assessment_type === "dental" ? getDentalImageUrl(selected.id) : getOralScreeningImageUrl(selected.id)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-blue-700">Open protected image for assessment #{selected.id}</a></div>}
          <label className="block text-sm font-semibold">Clinician observations<textarea value={observations} onChange={(e) => setObservations(e.target.value)} maxLength={5000} rows={4} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" /></label>
          <label className="block text-sm font-semibold">Review notes<textarea required minLength={1} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" /></label>
          <button disabled={!selectedId || saving} className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving review..." : "Save clinician review"}</button>
        </form>
      </div>
    </main>
  );
}

export default function DoctorReviewsPage() {
  return <WorkspaceShell role="doctor"><ReviewsContent /></WorkspaceShell>;
}
