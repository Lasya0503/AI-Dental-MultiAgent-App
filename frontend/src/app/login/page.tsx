"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await login({ email, password });
      toast.success("Signed in successfully");
      const destination =
        result.data.role === "admin"
          ? "/admin"
          : result.data.role === "doctor"
            ? "/doctor"
            : "/patient";
      router.push(destination);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_0.85fr]">
      <section className="hidden flex-col justify-between bg-slate-950 p-12 text-white lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-teal-500">
            <Stethoscope className="size-5" />
          </div>
          <span className="text-xl font-bold">DentaAI</span>
        </Link>
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-teal-300">Secure clinical workspace</p>
          <h1 className="mt-4 text-5xl font-bold leading-tight">
            Continue where you left off.
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-300">
            Access role-based patient, clinician, and administrative workflows.
          </p>
        </div>
        <p className="text-sm text-slate-400">Protected by secure HttpOnly session cookies</p>
      </section>

      <section className="flex items-center justify-center bg-slate-50 px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Stethoscope className="size-4" />
              </div>
              <span className="font-bold">DentaAI</span>
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <LockKeyhole className="size-5" />
            </div>
            <h2 className="mt-5 text-2xl font-bold">Sign in to DentaAI</h2>
            <p className="mt-2 text-sm text-slate-600">Enter your account credentials.</p>
            <form onSubmit={submit} className="mt-7 space-y-5">
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">Email address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
                  placeholder="you@example.com"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">Password</span>
                <div className="relative mt-2">
                  <input
                    type={visible ? "text" : "password"}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 px-3 pr-11 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible((value) => !value)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500"
                    aria-label={visible ? "Hide password" : "Show password"}
                  >
                    {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </label>
              <button
                type="submit"
                disabled={loading}
                className="h-11 w-full rounded-lg bg-teal-600 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-600">
              New patient?{" "}
              <Link href="/register" className="font-semibold text-teal-700 hover:text-teal-800">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
