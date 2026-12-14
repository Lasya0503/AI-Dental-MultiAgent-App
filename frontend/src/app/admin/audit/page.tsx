"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { listAuditLogs } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

function AuditContent() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    listAuditLogs().then((result) => setItems(result.data))
      .catch((error) => toast.error(error instanceof Error ? error.message : "Could not load audit activity"));
  }, []);
  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold text-teal-700">Administrator</p>
        <h1 className="mt-1 text-3xl font-bold">Audit activity</h1>
        <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-6">
          {items.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No audit activity recorded.</p> : <div className="divide-y divide-slate-100">{items.map((item) => <div key={String(item.id)} className="py-3"><p className="text-sm font-semibold">{String(item.action)}</p><p className="mt-1 text-xs text-slate-500">{String(item.entity_type)} #{String(item.entity_id)} · {String(item.created_at)}</p></div>)}</div>}
        </div>
      </div>
    </main>
  );
}

export default function AdminAuditPage() {
  return <WorkspaceShell role="admin"><AuditContent /></WorkspaceShell>;
}
