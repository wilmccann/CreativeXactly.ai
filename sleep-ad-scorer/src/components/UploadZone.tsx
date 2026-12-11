import { useEffect, useState } from "react";

export type Creative = { file?: File; url?: string } | null;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function UploadZone({ value, onChange }: { value: Creative; onChange: (c: Creative) => void }) {
  const [drag, setDrag] = useState(false);
  const [urlText, setUrlText] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!value?.file) { setPreview(value?.url ?? ""); return; }
    const u = URL.createObjectURL(value.file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [value]);

  const take = (file?: File) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) return setError("Use a JPG, PNG or WebP image.");
    if (file.size > 5 * 1024 * 1024) return setError("That image is over 5 MB. Use a smaller one.");
    setError("");
    onChange({ file });
  };
  const loadUrl = () => {
    if (!/^https?:\/\/\S+$/i.test(urlText.trim())) return setError("Enter a URL that starts with http:// or https://.");
    setError("");
    onChange({ url: urlText.trim() });
  };

  if (value) {
    return (
      <div className="relative rounded-lg border border-slate-200 bg-slate-100 overflow-hidden">
        {preview && <img src={preview} alt="The creative you're scoring" className="w-full max-h-72 object-contain" />}
        <button type="button" className="btn-quiet absolute top-2 right-2" onClick={() => { onChange(null); setUrlText(""); }}>Remove</button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <label
        className={`flex flex-col items-center justify-center h-40 px-4 text-center border-2 border-dashed rounded-lg cursor-pointer text-sm focus-within:ring-2 focus-within:ring-night-500 ${drag ? "border-night-500 bg-night-50" : "border-slate-300 hover:bg-slate-50"}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}
      >
        <span className="font-medium text-slate-700">Drop an image here, or <span className="text-night-700 underline">browse</span></span>
        <span className="text-xs text-slate-500 mt-1">JPG, PNG or WebP, up to 5 MB. For video, use a key frame.</span>
        <input type="file" className="sr-only" accept={TYPES.join(",")} onChange={(e) => take(e.target.files?.[0])} />
      </label>
      <div className="flex gap-2">
        <input aria-label="Image URL" className="field" placeholder="Or paste an image URL" value={urlText} onChange={(e) => setUrlText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); loadUrl(); } }} />
        <button type="button" className="btn-quiet" onClick={loadUrl} disabled={!urlText.trim()}>Load</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
