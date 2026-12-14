"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Camera, ScanLine, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Assessment, dentalHistory, getDentalImageUrl, uploadDentalImage } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

const teeth = [
  18, 17, 16, 15, 14, 13, 12, 11,
  21, 22, 23, 24, 25, 26, 27, 28,
  48, 47, 46, 45, 44, 43, 42, 41,
  31, 32, 33, 34, 35, 36, 37, 38,
];

export default function DentalPage() {
  return <WorkspaceShell role="patient"><DentalWorkspace /></WorkspaceShell>;
}

function DentalWorkspace() {
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [history, setHistory] = useState<Assessment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [imageType, setImageType] = useState<"intraoral" | "panoramic">("intraoral");
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    dentalHistory().then((result) => setHistory(result.data)).catch(() => setHistory([]));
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
      const captured = new File([blob], "dental-camera.png", { type: "image/png" });
      selectFile(captured);
    }, "image/png");
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  async function upload() {
    if (!file) {
      toast.error("Select or capture a dental image first");
      return;
    }
    setUploading(true);
    try {
      await uploadDentalImage(file, imageType);
      toast.success("Dental image prepared for clinician review");
      setFile(null);
      setPreview("");
      const result = await dentalHistory();
      setHistory(result.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-semibold text-teal-700">Dental Analysis</p>
        <h1 className="mt-1 text-3xl font-bold">Dental image workspace</h1>
        <div className="mt-8 grid gap-5 xl:grid-cols-[1fr_340px]">
          <section className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold">Input image</h2>
                  <p className="mt-1 text-sm text-slate-500">Choose an intraoral photograph or panoramic radiograph.</p>
                </div>
                <select value={imageType} onChange={(event) => {
                  const value = event.target.value;
                  if (value === "intraoral" || value === "panoramic") setImageType(value);
                }} className="h-10 rounded-lg border border-slate-300 px-3 text-sm">
                  <option value="intraoral">Intraoral photograph</option>
                  <option value="panoramic">Panoramic X-ray</option>
                </select>
              </div>
              {preview ? (
                <div className="relative mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Dental image preview" className="mx-auto max-h-[420px] w-full object-contain" />
                  <button type="button" onClick={() => { setPreview(""); setFile(null); }} className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white text-slate-700 shadow">
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <label onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const selected = event.dataTransfer.files[0]; if (selected) selectFile(selected); }}
                  className="mt-5 flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center transition hover:border-teal-500">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Upload className="size-6" /></div>
                  <p className="mt-4 font-semibold">Drop an image here or browse</p>
                  <p className="mt-1 text-sm text-slate-500">JPEG or PNG, up to 10 MB</p>
                  <input ref={inputRef} type="file" accept="image/jpeg,image/png" onChange={handleFile} className="hidden" />
                </label>
              )}
              <div className="mt-4 flex gap-3">
                <button type="button" onClick={() => inputRef.current?.click()} className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold"><Upload className="size-4" /> Replace</button>
                <button type="button" onClick={startCamera} className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold"><Camera className="size-4" /> Camera</button>
                <button type="button" disabled={!file || uploading} onClick={upload} className="ml-auto h-10 rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white disabled:opacity-50">{uploading ? "Uploading..." : "Prepare assessment"}</button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">FDI 32-tooth chart</h2>
              <div className="mt-5 grid grid-cols-8 gap-2">
                {teeth.map((tooth) => (
                  <button key={tooth} type="button" onClick={() => setSelectedTooth(tooth)} className={`aspect-square rounded-lg border text-xs font-bold ${selectedTooth === tooth ? "border-teal-600 bg-teal-50 text-teal-800" : "border-slate-200 text-slate-600"}`}>
                    {tooth}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-sm text-slate-500">{selectedTooth ? `Selected tooth ${selectedTooth}` : "Select a tooth for future findings review."}</p>
            </div>
          </section>

          <aside className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <ScanLine className="size-5 text-teal-700" />
              <h2 className="mt-4 font-bold">AI model status</h2>
              <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">AI model integration pending</p>
              <p className="mt-4 text-xs leading-5 text-slate-500">YOLOv8, segmentation, and FDI interfaces remain inactive until authorized models are integrated.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Previous assessments</h2>
              {history.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500">No previous dental assessments</p> : (
                <div className="mt-4 space-y-3">{history.map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm"><p className="font-semibold">Assessment #{item.id}</p><p className="mt-1 text-xs text-slate-500">{item.status}</p><a href={getDentalImageUrl(item.id)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-teal-700">Open protected image</a></div>)}</div>
              )}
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
              <button type="button" onClick={captureCameraImage} className="h-10 rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white">Capture</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
