"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { User } from "@/lib/api";
import { getPatientProfile, updatePatientProfile, applyAsDoctor } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function ProfileContent() {
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [specialization, setSpecialization] = useState("");

  useEffect(() => {
    getPatientProfile().then(({ data }) => {
      setUser(data.user);
      setFullName(data.user.full_name);
      setDateOfBirth(data.profile?.date_of_birth ?? "");
      setPhone(data.profile?.phone ?? "");
      setBloodGroup(data.profile?.blood_group ?? "");
      setAddress(data.profile?.address ?? "");
    }).catch((error) => toast.error(error instanceof Error ? error.message : "Could not load profile"));
  }, []);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await updatePatientProfile({
        full_name: fullName,
        date_of_birth: dateOfBirth || null,
        phone,
        blood_group: bloodGroup,
        address,
      });
      setUser(result.data.user);
      toast.success("Profile saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Profile could not be saved");
    } finally {
      setSaving(false);
    }
  }

  async function submitDoctorApplication(event: FormEvent) {
    event.preventDefault();
    try {
      await applyAsDoctor({ registration_number: registrationNumber, specialization });
      setRegistrationNumber("");
      setSpecialization("");
      toast.success("Application submitted for administrator review");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Application could not be submitted");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold text-teal-700">Account</p>
        <h1 className="mt-1 text-3xl font-bold">Profile and settings</h1>
        <form onSubmit={saveProfile} className="mt-7 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold">Patient profile</h2>
          <p className="mt-1 text-sm text-slate-500">{user?.email}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Full name<input required minLength={2} maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
            <label className="text-sm font-semibold">Date of birth<input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
            <label className="text-sm font-semibold">Phone<input maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
            <label className="text-sm font-semibold">Blood group<input maxLength={10} value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
            <label className="text-sm font-semibold sm:col-span-2">Address<textarea maxLength={2000} rows={3} value={address} onChange={(e) => setAddress(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" /></label>
          </div>
          <button disabled={saving} className="mt-5 h-10 rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save profile"}</button>
        </form>

        <form onSubmit={submitDoctorApplication} className="mt-5 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold">Apply for clinician access</h2>
          <p className="mt-1 text-sm text-slate-500">Doctor access is granted only after administrator review.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Registration number<input required minLength={2} maxLength={100} value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
            <label className="text-sm font-semibold">Specialization<input required minLength={2} maxLength={150} value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
          </div>
          <button className="mt-5 h-10 rounded-lg border border-teal-600 px-5 text-sm font-semibold text-teal-700">Submit application</button>
        </form>
      </div>
    </main>
  );
}

export default function PatientProfilePage() {
  return <WorkspaceShell role="patient"><ProfileContent /></WorkspaceShell>;
}
