"use client";
import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { getPdfLib, loadPdf } from "./libs";
import OrderList from "./OrderList";

interface Doc {
  id: number;
  file: File;
  pages?: number;
  error?: string;
}
let nextId = 1;

export default function Merge() {
  const [items, setItems] = useState<Doc[]>([]);
  const [name, setName] = useState("gabungan");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const add = async (files: File[]) => {
    const pdfs = files.filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    const fresh = pdfs.map((file) => ({ id: nextId++, file }));
    setItems((x) => [...x, ...fresh]);
    // count pages (also catches locked or broken files early)
    for (const it of fresh) {
      try {
        const doc = await loadPdf(new Uint8Array(await it.file.arrayBuffer()), it.file.name);
        setItems((x) => x.map((y) => (y.id === it.id ? { ...y, pages: doc.getPageCount() } : y)));
      } catch (e) {
        setItems((x) => x.map((y) => (y.id === it.id ? { ...y, error: (e as Error).message } : y)));
      }
    }
  };

  const ok = items.filter((i) => i.pages);
  const total = ok.reduce((s, i) => s + (i.pages ?? 0), 0);

  const merge = async () => {
    setBusy(true);
    setMsg("");
    try {
      const { PDFDocument } = await getPdfLib();
      const out = await PDFDocument.create();
      for (const it of ok) {
        const src = await loadPdf(new Uint8Array(await it.file.arrayBuffer()), it.file.name);
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      out.setTitle(name);
      out.setProducer("cakraawala.github.io");
      const bytes = await out.save();
      downloadBlob(`${name.trim() || "gabungan"}.pdf`, bytes, "application/pdf");
      setMsg(`${ok.length} file digabung jadi ${total} halaman, ${fmtBytes(bytes.length)}.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
      <div className="space-y-3">
        <FileDrop onFiles={add} accept=".pdf,application/pdf" multiple compact={items.length > 0} title="Pilih beberapa PDF" hint="Misalnya CV, surat lamaran, dan ijazah jadi satu file." />
        <OrderList
          items={items}
          onChange={setItems}
          render={(it) => (
            <>
              <p className="truncate font-medium">{it.file.name}</p>
              <p className={it.error ? "text-xs text-maroon" : "text-muted"}>{it.error ?? `${fmtBytes(it.file.size)}${it.pages ? ` · ${it.pages} halaman` : " · membaca..."}`}</p>
            </>
          )}
        />
      </div>
      <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">{ok.length ? `${ok.length} file, total ${total} halaman. Atur urutan dengan tombol panah.` : "Tambahkan minimal dua PDF."}</p>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Nama file</span>
          <input value={name} onChange={(e) => setName(e.target.value.replace(/[\\/:*?"<>|]/g, ""))} className="w-full rounded-lg border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none" />
        </label>
        <button className="btn-tool-solid w-full" disabled={ok.length < 2 || busy} onClick={merge}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}
          {busy ? "Menggabungkan..." : "Gabung PDF"}
        </button>
        {msg && <p className="text-sm text-muted">{msg}</p>}
      </div>
    </div>
  );
}
