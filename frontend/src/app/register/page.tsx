
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  Eye,
  EyeOff,
  ShieldPlus,
  Stethoscope,
  UserRound,
  Clock,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  registerPatient,
  applyAsDoctor,
  logout,
  login,
} from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [role, setRole] = useState<"patient" | "doctor">("patient");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [specialization, setSpecialization] = useState("");

  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [completed, setCompleted] = useState(false);

  const inputClass =
    "mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 disabled:bg-slate-100";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (
      role === "doctor" &&
      (registrationNumber.trim().length < 2 ||
        specialization.trim().length < 2)
    ) {
      toast.error("Enter valid professional details");
      return;
    }

    setLoading(true);

    try {
      if (!accountCreated) {
        await registerPatient({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          confirm_password: confirmPassword,
        });

        setAccountCreated(true);
      }

      if (role === "doctor") {
        if (!applicationSubmitted) {
          // Authenticate the newly created account.
          const result = await login({
            email: email.trim(),
            password,
          });

          if (result.data.role !== "patient") {
            throw new Error("This account is not eligible for a new doctor application");
          }

          await applyAsDoctor({
            registration_number: registrationNumber.trim(),
            specialization: specialization.trim(),
          });

          setApplicationSubmitted(true);
        }

        await logout();

        setPassword("");
        setConfirmPassword("");
        setCompleted(true);

        toast.success(
          "Doctor application submitted successfully"
        );
      } else {
        toast.success("Patient account created");
        router.push("/patient");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[0.85fr_1fr]">

      {/* LEFT SECTION */}
      <section className="flex flex-col justify-between bg-slate-950 p-8 text-white lg:p-12">

        <Link href="/" className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-teal-500">
            <Stethoscope className="size-5" />
          </div>

          <span className="text-xl font-bold">
            DentaAI
          </span>
        </Link>

        <div className="hidden max-w-lg lg:block">
          <p className="text-sm font-semibold text-teal-300">
            {role === "patient"
              ? "Patient access"
              : "Healthcare professional access"}
          </p>

          <h1 className="mt-4 text-5xl font-bold leading-tight">
            {role === "patient"
              ? "Your dental care, clearly organized."
              : "Intelligent tools for better clinical decisions."}
          </h1>

          <p className="mt-5 leading-relaxed text-slate-400">
            {role === "patient"
              ? "Access dental assessments, oral screening, medical history and clinical reports."
              : "Access assigned patient records, AI-assisted dental assessments and clinical reporting tools after administrator verification."}
          </p>
        </div>

        <p className="hidden text-sm text-slate-400 lg:block">
          Patient accounts are created immediately.
          Doctor accounts require administrator approval.
          Administrator accounts are securely provisioned.
        </p>

      </section>

      {/* RIGHT SECTION */}
      <section className="flex items-center justify-center bg-slate-50 px-5 py-12">

        <div className="w-full max-w-md">

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5">

            {completed ? (

              /* SUCCESS SCREEN */
              <div className="py-5 text-center">

                <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                  <CheckCircle className="size-8" />
                </div>

                <h2 className="mt-5 text-2xl font-bold">
                  Application submitted
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Your doctor registration has been submitted
                  successfully for administrator verification.
                </p>

                <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700">
                  <Clock className="size-5" />
                  Pending administrator approval
                </div>

                <p className="mt-5 text-sm text-slate-500">
                  Once approved, sign in using your registered
                  email and password to access the Doctor Portal.
                </p>

                <Link
                  href="/login"
                  className="mt-6 flex h-11 items-center justify-center rounded-lg bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Go to login
                </Link>

              </div>

            ) : (

              <>

                <div className="flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <ShieldPlus className="size-5" />
                </div>

                <h2 className="mt-5 text-2xl font-bold">
                  Create your account
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Select your account type to continue.
                </p>

                {/* ROLE SELECTION */}
                <div className="mt-6 grid grid-cols-2 gap-3">

                  <button
                    type="button"
                    disabled={loading || accountCreated}
                    onClick={() => setRole("patient")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      role === "patient"
                        ? "border-teal-600 bg-teal-50 text-teal-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <UserRound className="size-5" />
                    Patient
                  </button>

                  <button
                    type="button"
                    disabled={loading || accountCreated}
                    onClick={() => setRole("doctor")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      role === "doctor"
                        ? "border-teal-600 bg-teal-50 text-teal-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Stethoscope className="size-5" />
                    Doctor
                  </button>

                </div>

                <form
                  onSubmit={submit}
                  className="mt-7 space-y-4"
                >

                  {/* FULL NAME */}
                  <label className="block">
                    <span className="text-sm font-semibold">
                      Full name
                    </span>

                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      disabled={loading || accountCreated}
                      value={fullName}
                      onChange={(event) =>
                        setFullName(event.target.value)
                      }
                      className={inputClass}
                      placeholder={
                        role === "doctor"
                          ? "Dr. Full Name"
                          : "Enter full name"
                      }
                    />
                  </label>

                  {/* EMAIL */}
                  <label className="block">
                    <span className="text-sm font-semibold">
                      Email address
                    </span>

                    <input
                      required
                      type="email"
                      disabled={loading || accountCreated}
                      value={email}
                      onChange={(event) =>
                        setEmail(event.target.value)
                      }
                      className={inputClass}
                      placeholder="Enter email address"
                    />
                  </label>

                  {/* DOCTOR PROFESSIONAL DETAILS */}
                  {role === "doctor" && (
                    <>

                      <label className="block">
                        <span className="text-sm font-semibold">
                          Dental Council Registration Number
                        </span>

                        <input
                          required
                          minLength={2}
                          maxLength={100}
                          disabled={loading || applicationSubmitted}
                          value={registrationNumber}
                          onChange={(event) =>
                            setRegistrationNumber(event.target.value)
                          }
                          className={inputClass}
                          placeholder="Enter registration number"
                        />
                      </label>

                      <label className="block">
                        <span className="text-sm font-semibold">
                          Specialization
                        </span>

                        <select
                          required
                          disabled={loading || applicationSubmitted}
                          value={specialization}
                          onChange={(event) =>
                            setSpecialization(event.target.value)
                          }
                          className={inputClass}
                        >
                          <option value="">
                            Select specialization
                          </option>

                          <option value="General Dentistry">
                            General Dentistry
                          </option>

                          <option value="Orthodontics">
                            Orthodontics
                          </option>

                          <option value="Periodontics">
                            Periodontics
                          </option>

                          <option value="Endodontics">
                            Endodontics
                          </option>

                          <option value="Prosthodontics">
                            Prosthodontics
                          </option>

                          <option value="Oral and Maxillofacial Surgery">
                            Oral and Maxillofacial Surgery
                          </option>

                          <option value="Oral Medicine and Radiology">
                            Oral Medicine and Radiology
                          </option>

                          <option value="Oral Pathology">
                            Oral Pathology
                          </option>

                          <option value="Pediatric Dentistry">
                            Pediatric Dentistry
                          </option>

                          <option value="Public Health Dentistry">
                            Public Health Dentistry
                          </option>

                          <option value="Other">
                            Other
                          </option>

                        </select>
                      </label>

                    </>
                  )}

                  {/* PASSWORD */}
                  <label className="block">
                    <span className="text-sm font-semibold">
                      Password
                    </span>

                    <input
                      required
                      type={visible ? "text" : "password"}
                      minLength={8}
                      maxLength={128}
                      disabled={loading || accountCreated}
                      value={password}
                      onChange={(event) =>
                        setPassword(event.target.value)
                      }
                      className={inputClass}
                      placeholder="Minimum 8 characters"
                    />
                  </label>

                  {/* CONFIRM PASSWORD */}
                  <label className="block">
                    <span className="text-sm font-semibold">
                      Confirm password
                    </span>

                    <input
                      required
                      type={visible ? "text" : "password"}
                      minLength={8}
                      maxLength={128}
                      disabled={loading || accountCreated}
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      className={inputClass}
                      placeholder="Confirm your password"
                    />
                  </label>

                  {/* SHOW PASSWORD */}
                  <button
                    type="button"
                    onClick={() =>
                      setVisible((value) => !value)
                    }
                    className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600"
                  >
                    {visible ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}

                    {visible
                      ? "Hide passwords"
                      : "Show passwords"}
                  </button>

                  {/* APPROVAL NOTICE */}
                  {role === "doctor" && (
                    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                      <Clock className="mt-0.5 size-5 shrink-0 text-amber-600" />

                      <div>
                        <p className="text-sm font-semibold text-amber-800">
                          Administrator verification required
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-amber-700">
                          Your professional details will be
                          reviewed before access to the Doctor
                          Portal is granted.
                        </p>
                      </div>

                    </div>
                  )}

                  {accountCreated && role === "doctor" && (
                    <p className="text-xs text-slate-600">
                      Your account has been created. If the
                      application could not be completed, retry
                      using the button below.
                    </p>
                  )}

                  {/* SUBMIT BUTTON */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="h-11 w-full rounded-lg bg-teal-600 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                  >
                    {loading
                      ? "Processing..."
                      : role === "doctor"
                        ? applicationSubmitted
                          ? "Complete registration"
                          : accountCreated
                            ? "Retry doctor application"
                            : "Submit doctor application"
                        : "Create patient account"}
                  </button>

                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                  Already registered?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-teal-700"
                  >
                    Sign in
                  </Link>
                </p>

              </>

            )}

          </div>

        </div>

      </section>

    </main>
  );
}
