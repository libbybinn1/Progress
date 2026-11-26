"use client";
// Drag-and-drop / picker for the contract file (PDF or .txt).

import { useRef, useState } from "react";
import { FileUp, Sparkles } from "lucide-react";
import { cn } from "cn";

const ACCEPT = ".pdf,.txt,application/pdf,text/plain";

function isAccepted(file: File) {
  return /\.(pdf|txt)$/i.test(file.name) || file.type === "application/pdf" || file.type === "text/plain";
}

export function ContractDropzone({
  onFile,
  disabled,
}: {
  onFile: (file: File) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [rejected, setRejected] = useState(false);

  const take = (file: File | undefined) => {
    if (!file) return;
    if (!isAccepted(file)) {
      setRejected(true);
      return;
    }
    setRejected(false);
    onFile(file);
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!disabled) take(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "w-full rounded-xl border-2 border-dashed bg-white px-4 py-10 text-center shadow-sm transition-all sm:p-12",
          "border-indigo-300 hover:border-indigo-500 hover:bg-indigo-50/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          dragOver && "border-indigo-500 bg-indigo-50/60",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
          <FileUp className="size-7" aria-hidden />
        </span>
        <span className="mb-1 block text-base font-bold text-slate-900">גררי לכאן את קובץ החוזה או לחצי לבחירה</span>
        <span className="mb-4 block text-sm text-slate-500">
          <bdi>PDF</bdi> או קובץ טקסט — ה-<bdi>AI</bdi> ימלא את התבנית מתוך החוזה
        </span>
        <span className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm">
          <Sparkles className="size-4" aria-hidden />
          העלאת חוזה
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {rejected && (
        <p className="mt-2 text-sm text-rose-600" role="alert">
          ניתן להעלות רק קובץ <bdi>PDF</bdi> או <bdi>TXT</bdi>
        </p>
      )}
    </div>
  );
}
