"use client";
import { useRef, useState } from "react";
import { Upload } from "lucide-react";

/**
 * Drop zone + file picker. Files stay in the browser; nothing is uploaded.
 * `accept` follows the <input accept> syntax, e.g. "image/*" or ".pdf,application/pdf".
 */
export default function FileDrop({
  onFiles,
  accept,
  multiple = false,
  title = "Pilih file atau seret ke sini",
  hint,
  compact = false,
}: {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  hint?: string;
  compact?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
      className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors ${
        compact ? "px-4 py-5" : "px-6 py-10"
      } ${over ? "border-ink bg-ink/5" : "border-line bg-surface"}`}
    >
      <Upload size={compact ? 20 : 26} className="text-muted" />
      <p className="font-medium">{title}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <button type="button" onClick={() => ref.current?.click()} className="btn-tool mt-1">
        Pilih file
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
