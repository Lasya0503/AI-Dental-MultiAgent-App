"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Camera, Upload, X, Activity } from "lucide-react";
import { toast } from "sonner";
import { Assessment, getOralScreeningImageUrl, oralScreeningHistory, uploadOralScreeningImage } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

export default function ScreeningPage() {
  return <WorkspaceShell role="patient"><ScreeningWorkspace /></WorkspaceShell>;
}

function ScreeningWorkspace() {
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [history, setHistory] = useState<Assessment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [lesionLocation, setLesionLocation] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    oralScreeningHistory().then((result) => setHistory(result.data)).catch(() => setHistory([]));
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  function selectFile(selected: File) {
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (selected) selectFile(selected);
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      toast.error("Camera permission is unavailable in this browser");
    }
  }

  function captureCameraImage() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const captured = new File([blob], "oral-mucosa-camera.png", { type: "image/png" });
      selectFile(captured);
    }, "image/png");
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  async function upload() {
    if (!file) return;
    setUploading(true);
    try {
      await uploadOralScreeningImage(file, lesionLocation);
      toast.success("Screening image prepared safely");
      setFile(null);
      setPreview("");
      const result = await oralScreeningHistory();
      setHistory(result.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold text-amber-700">Oral Cancer Screening</p>
        <h1 className="mt-1 text-3xl font-bold">Oral mucosal screening</h1>
        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_0.36fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            {preview ? (
              <div className="relative overflow-hidden rounded-xl bg-slate-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Oral mucosa preview" className="mx-auto max-h-[420px] w-full object-contain" />
                <button type="button" onClick={() => { setPreview(""); setFile(null); }} className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white"><X className="size-4" /></button>
              </div>
            ) : (
              <label onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const selected = event.dataTransfer.files[0]; if (selected) selectFile(selected); }}
                className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"><Upload className="size-6" /></div>
                <p className="mt-4 font-semibold">Upload an oral mucosa image</p>
                <p className="mt-1 text-sm text-slate-500">JPEG or PNG, up to 10 MB</p>
                <input ref={inputRef} type="file" accept="image/jpeg,image/png" onChange={handleFile} className="hidden" />
              </label>
            )}
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => inputRef.current?.click()} className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold"><Upload className="size-4" /> Replace</button>
              <button type="button" onClick={startCamera} className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold"><Camera className="size-4" /> Camera</button>
              <button type="button" disabled={!file || uploading} onClick={upload} className="ml-auto h-10 rounded-lg bg-amber-600 px-5 text-sm font-semibold text-white disabled:opacity-50">{uploading ? "Uploading..." : "Prepare screening"}</button>
            </div>
            <label className="mt-5 block text-sm font-semibold text-slate-700" htmlFor="lesion-location">Lesion location (optional)</label>
            <select id="lesion-location" value={lesionLocation} onChange={(event) => setLesionLocation(event.target.value)} className="mt-2 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm">
              <option value="">Select location</option>
              <option value="tongue">Tongue</option>
              <option value="cheek">Inner cheek</option>
              <option value="gum">Gum</option>
              <option value="floor_of_mouth">Floor of mouth</option>
              <option value="palate">Palate</option>
              <option value="lip">Lip</option>
              <option value="other">Other / unsure</option>
            </select>
          </div>
          <aside className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <Activity className="size-5 text-amber-700" />
              <h2 className="mt-4 font-bold">Screening status</h2>
              <p className="mt-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">AI screening unavailable until a trained model is integrated.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-bold">Screening history</h2>
              {history.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500">No screening history</p> : <div className="mt-4 space-y-2">{history.map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm"><p className="font-semibold">Screening #{item.id}</p><p className="mt-1 text-xs text-slate-500">{item.status}</p><a href={getOralScreeningImageUrl(item.id)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-amber-700">Open protected image</a></div>)}</div>}
            </div>
          </aside>
        </div>
      </div>
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-5">
          <div className="w-full max-w-lg rounded-2xl bg-white p-4">
            <video ref={videoRef} autoPlay playsInline muted className="aspect-video w-full rounded-xl bg-slate-950" />
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" onClick={() => { streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; setCameraOpen(false); }} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold">Cancel</button>
              <button type="button" onClick={captureCameraImage} className="h-10 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white">Capture</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
