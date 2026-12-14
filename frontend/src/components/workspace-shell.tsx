"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageCircleMore,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { getCurrentUser, logout, User } from "@/lib/api";
import { AuthGuard } from "@/components/auth-guard";

const navigation = {
  patient: [
    { href: "/patient", label: "Overview", icon: LayoutDashboard },
    { href: "/patient/dental", label: "Dental Analysis", icon: Stethoscope },
    { href: "/patient/consultation", label: "AI Consultation", icon: MessageCircleMore },
    { href: "/patient/screening", label: "Oral Screening", icon: Activity },
    { href: "/patient/medical-history", label: "Medical History", icon: ClipboardList },
    { href: "/patient/reports", label: "Reports", icon: FileText },
    { href: "/patient/profile", label: "Profile", icon: UserRound },
  ],
  doctor: [
    { href: "/doctor", label: "Review Queue", icon: LayoutDashboard },
    { href: "/doctor/patients", label: "Assigned Patients", icon: UserRound },
    { href: "/doctor/reports", label: "Reports", icon: FileText },
    { href: "/doctor/reviews", label: "Assessment Reviews", icon: ClipboardList },
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/doctors", label: "Doctor Approval", icon: ShieldCheck },
    { href: "/admin/assignments", label: "Assignments", icon: UserRound },
    { href: "/admin/audit", label: "Audit Activity", icon: ClipboardList },
  ],
};

function ShellContent({
  children,
  role,
}: {
  children: React.ReactNode;
  role: "patient" | "doctor" | "admin";
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    getCurrentUser()
      .then((result) => setUser(result.data))
      .catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not log out");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:flex-col md:border-b-0 md:border-r">
        <Link href="/" className="flex items-center gap-3 px-5 py-5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white"><Stethoscope className="size-5" /></span>
          <span><span className="block font-bold">DentaAI</span><span className="block text-xs capitalize text-slate-500">{role} workspace</span></span>
        </Link>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:flex-1 md:overflow-y-auto md:pb-5">
          {navigation[role].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-teal-50 hover:text-teal-800 md:mb-1">
              <Icon className="size-4" />{label}
            </Link>
          ))}
          {role === "patient" && <Link href="/patient/profile" className="hidden items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 md:flex"><Settings className="size-4" /> Settings</Link>}
        </nav>
        <div className="hidden border-t border-slate-200 p-4 md:block">
          <p className="truncate text-sm font-semibold">{user?.full_name ?? "Authenticated user"}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
          <button type="button" onClick={handleLogout} className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700"><LogOut className="size-4" /> Sign out</button>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 md:hidden">
          <span className="truncate text-xs text-slate-600">{user?.full_name ?? `${role} account`}</span>
          <button type="button" onClick={handleLogout} className="flex items-center gap-1 text-xs font-semibold text-slate-600"><LogOut className="size-3" /> Sign out</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="hidden h-16 items-center justify-between border-b border-slate-200 bg-white px-8 md:flex">
          <p className="text-sm text-slate-500">Clinical research workspace</p>
          <button type="button" onClick={handleLogout} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-red-700"><LogOut className="size-4" /> Sign out</button>
        </header>
        {children}
        <footer className="px-5 pb-5 pt-1 text-center text-xs text-slate-500">
          Research prototype only. Not a certified medical diagnostic device.
        </footer>
      </div>
    </div>
  );
}

export function WorkspaceShell({
  children,
  role,
}: {
  children: React.ReactNode;
  role: "patient" | "doctor" | "admin";
}) {
  return (
    <AuthGuard roles={[role]}>
      <ShellContent role={role}>{children}</ShellContent>
    </AuthGuard>
  );
}
