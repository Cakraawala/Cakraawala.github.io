"use client";
import { useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Plus, Trash2, Upload, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { downloadText } from "@/lib/format";
import { DEFAULT_BOARD, LABELS, addCard, addColumn, moveCard, nudge, parseBoard, removeCard, removeColumn, renameColumn, updateCard, type Board, type Card, type Label } from "@/lib/kanban";

// shade 500 tetap sama di mode terang dan gelap
const LABEL_BG: Record<Label, string> = { none: "bg-line", merah: "bg-red-500", kuning: "bg-yellow-500", hijau: "bg-emerald-500", biru: "bg-sky-500" };
const MAX_COLS = 8;

export default function PapanKanbanPage() {
  const [board, setBoard] = useLocalStorage<Board>("kanban", DEFAULT_BOARD);
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const total = board.columns.reduce((s, c) => s + c.cards.length, 0);

  const importFile = async (f: File | undefined) => {
    if (!f) return;
    const b = parseBoard(await f.text());
    if (!b) return setErr("File tidak bisa dibaca. Pakai file hasil Ekspor dari halaman ini.");
    if (total && !confirm("Ganti papan sekarang dengan isi file?")) return;
    setErr("");
    setBoard(b);
  };
  const drop = (col: number, index: number) => {
    if (drag) setBoard((b) => moveCard(b, drag, col, index));
    setDrag(null);
  };

  return (
    <ToolLayout title="Papan Kanban">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setBoard((b) => addColumn(b, ""))} disabled={board.columns.length >= MAX_COLS} className="btn-tool">
            <Plus size={15} /> Kolom
          </button>
          <button onClick={() => downloadText(`kanban-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(board, null, 2), "application/json")} className="btn-tool">
            <Download size={15} /> Ekspor
          </button>
          <button onClick={() => fileRef.current?.click()} className="btn-tool">
            <Upload size={15} /> Impor
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => (importFile(e.target.files?.[0]), (e.target.value = ""))} />
          <span className="ml-auto text-sm text-muted">{total} kartu · tersimpan di browser ini</span>
        </div>
        {err && <p className="text-sm text-maroon">{err}</p>}

        <div className="min-w-0 overflow-x-auto pb-3">
          <div className="flex items-start gap-3">
            {board.columns.map((col, ci) => (
              <section
                key={col.id}
                onDragOver={(e) => drag && e.preventDefault()}
                onDrop={() => drop(ci, col.cards.length)}
                className={`flex w-72 flex-shrink-0 flex-col gap-2 rounded-xl border bg-surface p-3 ${drag ? "border-dashed border-ink/40" : "border-line"}`}
              >
                <div className="flex items-center gap-1">
                  <input value={col.title} onChange={(e) => setBoard((b) => renameColumn(b, col.id, e.target.value))} className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 font-semibold hover:border-line focus:border-ink focus:outline-none" aria-label="Nama kolom" />
                  <span className="text-sm tabular-nums text-muted">{col.cards.length}</span>
                  <button
                    onClick={() => setBoard((b) => removeColumn(b, col.id))}
                    disabled={col.cards.length > 0 || board.columns.length <= 1}
                    title={col.cards.length ? "Kosongkan kolom dulu" : "Hapus kolom"}
                    className="p-1 text-muted hover:text-maroon disabled:opacity-30"
                    aria-label="Hapus kolom"
                  >
                    <X size={15} />
                  </button>
                </div>

                {col.cards.map((card, i) => (
                  <CardView
                    key={card.id}
                    card={card}
                    open={open === card.id}
                    first={ci === 0}
                    last={ci === board.columns.length - 1}
                    onToggle={() => setOpen(open === card.id ? null : card.id)}
                    onChange={(p) => setBoard((b) => updateCard(b, card.id, p))}
                    onNudge={(d) => setBoard((b) => nudge(b, card.id, d))}
                    onDelete={() => (setBoard((b) => removeCard(b, card.id)), setOpen(null))}
                    onDragStart={() => setDrag(card.id)}
                    onDragEnd={() => setDrag(null)}
                    onDropHere={() => drop(ci, i)}
                  />
                ))}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = e.currentTarget.elements.namedItem("t") as HTMLInputElement;
                    setBoard((b) => addCard(b, col.id, f.value));
                    f.value = "";
                  }}
                  className="flex gap-1"
                >
                  <input name="t" placeholder="Tambah kartu" maxLength={300} className="min-w-0 flex-1 rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm focus:border-ink focus:outline-none" />
                  <button type="submit" className="btn-tool px-2.5" aria-label="Tambah kartu">
                    <Plus size={15} />
                  </button>
                </form>
              </section>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted">Di komputer, kartu bisa diseret antar kolom. Di HP, ketuk kartu lalu pakai tombol panah. Data hanya ada di browser ini, ekspor untuk cadangan atau pindah perangkat.</p>
      </div>
    </ToolLayout>
  );
}

function CardView(props: {
  card: Card;
  open: boolean;
  first: boolean;
  last: boolean;
  onToggle: () => void;
  onChange: (p: Partial<Card>) => void;
  onNudge: (d: "left" | "right" | "up" | "down") => void;
  onDelete: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDropHere: () => void;
}) {
  const { card, open } = props;
  const arrow = "rounded-md border border-line p-1.5 hover:border-ink disabled:opacity-30";
  return (
    <div
      draggable={!open}
      onDragStart={props.onDragStart}
      onDragEnd={props.onDragEnd}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => (e.stopPropagation(), props.onDropHere())}
      className={`overflow-hidden rounded-lg border bg-bg ${open ? "border-ink" : "border-line"}`}
    >
      {card.label !== "none" && <div className={`h-1.5 ${LABEL_BG[card.label]}`} />}
      <button onClick={props.onToggle} className="block w-full cursor-grab px-3 py-2 text-left text-sm active:cursor-grabbing">
        <span className="whitespace-pre-wrap break-words">{card.title}</span>
        {card.note && !open && <span className="mt-1 block truncate text-xs text-muted">{card.note}</span>}
      </button>
      {open && (
        <div className="space-y-2 border-t border-line p-3">
          <input value={card.title} onChange={(e) => props.onChange({ title: e.target.value })} maxLength={300} className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm focus:border-ink focus:outline-none" aria-label="Judul kartu" />
          <textarea value={card.note} onChange={(e) => props.onChange({ note: e.target.value })} rows={3} maxLength={4000} placeholder="Catatan" className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm focus:border-ink focus:outline-none" />
          <div className="flex gap-1.5">
            {LABELS.map((l) => (
              <button key={l} onClick={() => props.onChange({ label: l })} aria-label={l === "none" ? "Tanpa label" : `Label ${l}`} aria-pressed={card.label === l} className={`h-6 w-6 rounded-full border-2 ${LABEL_BG[l]} ${card.label === l ? "border-ink" : "border-transparent"}`} />
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => props.onNudge("left")} disabled={props.first} className={arrow} aria-label="Pindah ke kolom kiri">
              <ChevronLeft size={15} />
            </button>
            <button onClick={() => props.onNudge("up")} className={arrow} aria-label="Naik">
              <ChevronUp size={15} />
            </button>
            <button onClick={() => props.onNudge("down")} className={arrow} aria-label="Turun">
              <ChevronDown size={15} />
            </button>
            <button onClick={() => props.onNudge("right")} disabled={props.last} className={arrow} aria-label="Pindah ke kolom kanan">
              <ChevronRight size={15} />
            </button>
            <button onClick={props.onDelete} className="ml-auto rounded-md p-1.5 text-muted hover:text-maroon" aria-label="Hapus kartu">
              <Trash2 size={15} />
            </button>
          </div>
          <p className="text-xs text-muted">Dibuat {new Date(card.created).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</p>
        </div>
      )}
    </div>
  );
}
