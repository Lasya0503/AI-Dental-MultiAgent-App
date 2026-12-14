"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  LockKeyhole,
  MessageCircleMore,
  ScanLine,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

const features = [
  {
    icon: ScanLine,
    title: "Dental Analysis",
    description:
      "Prepare dental photographs and panoramic radiographs for structured clinical review.",
    tone: "bg-teal-50 text-teal-700",
  },
  {
    icon: MessageCircleMore,
    title: "AI Consultation",
    description:
      "A continuous, context-aware consultation workspace with persistent medical history.",
    tone: "bg-blue-50 text-blue-700",
  },
  {
    icon: Activity,
    title: "Oral Cancer Screening",
    description:
      "Support clinician-led oral mucosal image review with transparent model integration status.",
    tone: "bg-amber-50 text-amber-700",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Stethoscope className="size-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">DentaAI</span>
          </Link>
          <div className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <Link href="#features" className="hover:text-teal-700">Features</Link>
            <Link href="#how-it-works" className="hover:text-teal-700">How it works</Link>
            <Link href="#privacy" className="hover:text-teal-700">Privacy</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,rgba(13,148,136,0.10),transparent_28%),radial-gradient(circle_at_10%_70%,rgba(37,99,235,0.08),transparent_24%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700">
              <ShieldCheck className="size-4" />
              Research prototype for clinician-supervised workflows
            </div>
            <h1 className="max-w-3xl text-5xl font-bold leading-[1.05] tracking-tight text-slate-950 sm:text-6xl">
              Connected intelligence for better oral health workflows
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              DentaAI brings dental imaging, continuous consultation, and oral
              mucosal screening into one secure, clinically supervised platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-600/15 transition hover:bg-teal-700"
              >
                Create patient account
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/10">
              <div className="rounded-2xl bg-slate-950 p-6 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Clinical workspace</span>
                  <span className="rounded-full bg-teal-400/15 px-2.5 py-1 text-xs text-teal-200">Protected</span>
                </div>
                <div className="mt-8 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/8 p-4">
                    <ScanLine className="size-5 text-teal-300" />
                    <p className="mt-3 text-xs text-slate-300">Dental image</p>
                    <p className="mt-1 text-sm font-semibold">Ready for review</p>
                  </div>
                  <div className="rounded-xl bg-white/8 p-4">
                    <BrainCircuit className="size-5 text-blue-300" />
                    <p className="mt-3 text-xs text-slate-300">AI engine</p>
                    <p className="mt-1 text-sm font-semibold">Integration pending</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3">
                    <CheckCircle2 className="size-5 text-teal-600" />
                    <div>
                      <div className="h-2 w-28 rounded bg-slate-200" />
                      <div className="mt-2 h-2 w-20 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">Platform capabilities</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">One clinical workflow, clearly structured</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="rounded-2xl border border-slate-200 p-6 shadow-sm">
                  <div className={`flex size-11 items-center justify-center rounded-xl ${feature.tone}`}>
                    <Icon className="size-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
                  <p className="mt-2 leading-7 text-slate-600">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="grid items-start gap-10 lg:grid-cols-3">
            {[
              ["1", "Secure intake", "Create an account and maintain a structured patient record."],
              ["2", "Clinical preparation", "Upload authorized images and document symptoms or history."],
              ["3", "Professional review", "Assessment workflows remain supervised by qualified clinicians."],
            ].map(([number, title, description]) => (
              <div key={number}>
                <div className="flex size-10 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">{number}</div>
                <h3 className="mt-5 text-xl font-bold">{title}</h3>
                <p className="mt-2 leading-7 text-slate-600">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="privacy" className="border-t border-slate-200 bg-slate-900 py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex gap-4">
            <LockKeyhole className="mt-1 size-6 shrink-0 text-teal-300" />
            <div>
              <h2 className="text-lg font-bold">Privacy and responsible use</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
                DentaAI is a research prototype, not a certified medical diagnostic device.
                Clinical findings must be reviewed by qualified healthcare professionals.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 py-6 text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 text-sm sm:flex-row sm:justify-between lg:px-8">
          <span>DentaAI research prototype</span>
          <span>For authorized academic and clinical evaluation only</span>
        </div>
      </footer>
    </main>
  );
}
