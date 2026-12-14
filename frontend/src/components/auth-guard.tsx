"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/api";

export function AuthGuard({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles: Array<"patient" | "doctor" | "admin">;
}) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    getCurrentUser()
      .then((result) => {
        if (!roles.includes(result.data.role)) {
          router.replace(
            result.data.role === "admin"
              ? "/admin"
              : result.data.role === "doctor"
                ? "/doctor"
                : "/patient"
          );
          return;
        }
        setAllowed(true);
      })
      .catch(() => router.replace("/login"));
  }, [roles, router]);

  if (!allowed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
      </main>
    );
  }
  return <>{children}</>;
}
