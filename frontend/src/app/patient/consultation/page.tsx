"use client";

import { FormEvent, useEffect, useState } from "react";
import { MessageCircleMore, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import {
  Consultation,
  ConsultationMessage,
  addConsultationMessage,
  createConsultation,
  getConsultation,
  listConsultations,
  updateConsultationState,
} from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

export default function ConsultationPage() {
  return <WorkspaceShell role="patient"><ConsultationWorkspace /></WorkspaceShell>;
}

function ConsultationWorkspace() {
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [active, setActive] = useState<Consultation | null>(null);
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const [content, setContent] = useState("");
  const [sharedStateText, setSharedStateText] = useState("");

  async function refresh(id?: number) {
    const list = await listConsultations();
    setConsultations(list.data);
    if (id) {
      const detail = await getConsultation(id);
      setActive(detail.data);
      setMessages(detail.messages);
      setSharedStateText(JSON.stringify(detail.data.shared_state ?? {}, null, 2));
    }
  }

  useEffect(() => {
    listConsultations()
      .then((list) => setConsultations(list.data))
      .catch(() => setConsultations([]));
  }, []);

  async function startConsultation() {
    try {
      const result = await createConsultation();
      await refresh(result.data.id);
      toast.success("Consultation session created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create consultation");
    }
  }

  async function openConsultation(consultation: Consultation) {
    try {
      await refresh(consultation.id);
    } catch {
      toast.error("Could not open consultation");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!active || !content.trim()) return;
    try {
      await addConsultationMessage(active.id, content.trim());
      setContent("");
      await refresh(active.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Message could not be saved");
    }

  }

  async function saveSharedState() {
    if (!active) return;
    try {
      const state = JSON.parse(sharedStateText || "{}") as Record<string, unknown>;
      await updateConsultationState(active.id, state);
      toast.success("Shared consultation state saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Shared state must be valid JSON");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-semibold text-blue-700">AI Consultation</p>
        <h1 className="mt-1 text-3xl font-bold">Continuous consultation</h1>
        <div className="mt-8 grid min-h-[620px] overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-[260px_1fr_280px]">
          <aside className="border-r border-slate-200 p-4">
            <button type="button" onClick={startConsultation} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-sm font-semibold text-white"><Plus className="size-4" /> New consultation</button>
            <div className="mt-4 space-y-2">
              {consultations.map((item) => (
                <button key={item.id} type="button" onClick={() => openConsultation(item)} className={`w-full rounded-lg px-3 py-3 text-left text-sm ${active?.id === item.id ? "bg-blue-50 text-blue-800" : "hover:bg-slate-50"}`}>
                  <span className="block font-semibold">{item.title}</span><span className="mt-1 block text-xs text-slate-500">{item.status}</span>
                </button>
              ))}
              {consultations.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No sessions yet</p>}
            </div>
          </aside>
          <section className="flex min-h-[620px] flex-col">
            <div className="flex-1 space-y-3 p-5">
              {messages.map((message) => <div key={message.id} className="max-w-[75%] rounded-2xl bg-slate-100 px-4 py-3 text-sm"><p>{message.content}</p><p className="mt-1 text-xs text-slate-400">{new Date(message.created_at).toLocaleString()}</p></div>)}
              {!active && <div className="mx-auto mt-28 max-w-sm text-center"><MessageCircleMore className="mx-auto size-10 text-slate-300" /><p className="mt-4 font-semibold">No consultation selected</p><p className="mt-1 text-sm text-slate-500">Create or select a persistent session.</p></div>}
            </div>
            <form onSubmit={submit} className="border-t border-slate-200 p-4">
              <div className="flex gap-2"><input value={content} onChange={(event) => setContent(event.target.value)} disabled={!active} placeholder="The clinical AI consultation engine is not yet connected" className="h-11 flex-1 rounded-lg border border-slate-300 px-4 text-sm disabled:bg-slate-50" /><button type="submit" disabled={!active} className="flex size-11 items-center justify-center rounded-lg bg-blue-600 text-white disabled:opacity-40"><Send className="size-4" /></button></div>
            </form>
          </section>
          <aside className="border-l border-slate-200 p-5">
            <h2 className="font-bold">Shared session state</h2>
            <label className="mt-4 block text-xs text-slate-500" htmlFor="shared-state">Structured context (JSON)</label>
            <textarea id="shared-state" value={sharedStateText} onChange={(event) => setSharedStateText(event.target.value)} disabled={!active} rows={10} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs disabled:bg-slate-50" placeholder="{&#10;  &quot;symptoms&quot;: []&#10;}" />
            <button type="button" onClick={saveSharedState} disabled={!active} className="mt-2 h-9 w-full rounded-lg border border-blue-200 text-sm font-semibold text-blue-700 disabled:opacity-40">Save context</button>
            <p className="mt-5 text-xs leading-5 text-amber-700">This prototype does not provide medical advice or AI-generated recommendations.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
