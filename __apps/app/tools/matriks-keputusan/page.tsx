"use client";
import { useMemo } from "react";
import { Plus, RotateCcw, Trophy, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { MAX_SCORE, rankOptions, type Criterion, type Option } from "@/lib/decision";

interface Matrix {
  title: string;
  criteria: Criterion[];
  options: Option[];
}
const EXAMPLE: Matrix = {
  title: "Pilih laptop",
  criteria: [
    { name: "Harga (10 = murah)", weight: 5 },
    { name: "Performa", weight: 4 },
    { name: "Baterai", weight: 3 },
    { name: "Berat (10 = ringan)", weight: 2 },
  ],
  options: [
    { name: "Laptop A", scores: [8, 5, 6, 7] },
    { name: "Laptop B", scores: [5, 9, 5, 5] },
    { name: "Laptop C", scores: [6, 7, 9, 8] },
  ],
};
const BLANK: Matrix = { title: "", criteria: [{ name: "Kriteria 1", weight: 3 }, { name: "Kriteria 2", weight: 3 }], options: [{ name: "Pilihan 1", scores: [5, 5] }, { name: "Pilihan 2", scores: [5, 5] }] };
const cell = "rounded-md border border-line bg-bg px-2 py-1.5 focus:border-ink focus:outline-none";

export default function MatriksKeputusanPage() {
  const [m, setM] = useLocalStorage<Matrix>("decision-matrix", EXAMPLE);
  const ranked = useMemo(() => rankOptions(m.criteria, m.options), [m]);
  const rankOf = (i: number) => ranked.find((r) => r.index === i)!;
  const winner = ranked[0];
  const tie = ranked.filter((r) => r.rank === 1).length > 1;

  const upd = (f: (x: Matrix) => Matrix) => setM((x) => f(structuredClone(x)));
  const addCriterion = () => upd((x) => ({ ...x, criteria: [...x.criteria, { name: `Kriteria ${x.criteria.length + 1}`, weight: 3 }], options: x.options.map((o) => ({ ...o, scores: [...o.scores, 5] })) }));
  const delCriterion = (i: number) => upd((x) => ({ ...x, criteria: x.criteria.filter((_, j) => j !== i), options: x.options.map((o) => ({ ...o, scores: o.scores.filter((_, j) => j !== i) })) }));
  const addOption = () => upd((x) => ({ ...x, options: [...x.options, { name: `Pilihan ${x.options.length + 1}`, scores: x.criteria.map(() => 5) }] }));
  const delOption = (i: number) => upd((x) => ({ ...x, options: x.options.filter((_, j) => j !== i) }));
  const summary = `${m.title || "Keputusan"}\n` + ranked.map((r) => `${r.rank}. ${r.name} - ${r.percent.toFixed(0)}%`).join("\n");

  return (
    <ToolLayout title="Matriks Keputusan">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <input value={m.title} onChange={(e) => upd((x) => ({ ...x, title: e.target.value }))} placeholder="Keputusan apa? mis. Pilih kos" className={`${cell} min-w-0 flex-1 py-2 text-lg font-medium`} />
          <button onClick={() => setM(BLANK)} className="btn-tool">
            <RotateCcw size={15} /> Kosongkan
          </button>
          <button onClick={() => setM(EXAMPLE)} className="btn-tool">
            Contoh
          </button>
        </div>

        <div className="min-w-0 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="p-3 text-left font-medium text-muted">Pilihan \ Kriteria</th>
                {m.criteria.map((c, i) => (
                  <th key={i} className="p-2 align-top font-normal">
                    <div className="flex items-center gap-1">
                      <input value={c.name} onChange={(e) => upd((x) => ((x.criteria[i].name = e.target.value), x))} className={`${cell} w-full min-w-24 font-medium`} aria-label={`Nama kriteria ${i + 1}`} />
                      <button onClick={() => delCriterion(i)} disabled={m.criteria.length < 2} className="p-1 text-muted hover:text-maroon disabled:opacity-30" aria-label="Hapus kriteria">
                        <X size={14} />
                      </button>
                    </div>
                    <label className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                      Bobot
                      <input type="range" min={1} max={5} value={c.weight} onChange={(e) => upd((x) => ((x.criteria[i].weight = Number(e.target.value)), x))} className="w-full accent-ink" />
                      <b className="w-3 text-ink">{c.weight}</b>
                    </label>
                  </th>
                ))}
                <th className="p-3 text-right font-medium text-muted">Skor</th>
              </tr>
            </thead>
            <tbody>
              {m.options.map((o, i) => {
                const r = rankOf(i);
                return (
                  <tr key={i} className="border-b border-line last:border-0">
                    <td className="p-2">
                      <div className="flex items-center gap-1">
                        <input value={o.name} onChange={(e) => upd((x) => ((x.options[i].name = e.target.value), x))} className={`${cell} w-full min-w-28 font-medium`} aria-label={`Nama pilihan ${i + 1}`} />
                        <button onClick={() => delOption(i)} disabled={m.options.length < 2} className="p-1 text-muted hover:text-maroon disabled:opacity-30" aria-label="Hapus pilihan">
                          <X size={14} />
                        </button>
                      </div>
                    </td>
                    {m.criteria.map((_, j) => (
                      <td key={j} className="p-2 text-center">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={MAX_SCORE}
                          value={o.scores[j] ?? 0}
                          onChange={(e) => upd((x) => ((x.options[i].scores[j] = Math.min(MAX_SCORE, Math.max(0, Number(e.target.value) || 0))), x))}
                          className={`${cell} w-16 text-center tabular-nums`}
                          aria-label={`Nilai ${o.name} untuk ${m.criteria[j].name}`}
                        />
                      </td>
                    ))}
                    <td className="p-3 text-right">
                      <b className={`tabular-nums ${r.rank === 1 ? "text-term" : ""}`}>{r.percent.toFixed(0)}%</b>
                      <span className="block text-xs text-muted">#{r.rank}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={addOption} disabled={m.options.length >= 10} className="btn-tool">
            <Plus size={15} /> Pilihan
          </button>
          <button onClick={addCriterion} disabled={m.criteria.length >= 8} className="btn-tool">
            <Plus size={15} /> Kriteria
          </button>
        </div>
        <p className="text-xs text-muted">Nilai 0-{MAX_SCORE}, makin besar makin bagus. Untuk hal yang lebih baik kalau kecil (harga, jarak), balik nilainya: paling murah dapat {MAX_SCORE}. Bobot 1-5 menunjukkan seberapa penting kriteria itu.</p>

        {winner && (
          <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 text-lg">
                <Trophy size={18} /> {tie ? "Seri di posisi pertama" : <>Paling cocok: <b>{winner.name}</b></>}
              </p>
              <CopyButton text={summary} label="Salin hasil" className="btn-tool" />
            </div>
            <ul className="space-y-2">
              {ranked.map((r) => (
                <li key={r.index} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>
                      {r.rank}. {r.name}
                    </span>
                    <span className="tabular-nums text-muted">{r.percent.toFixed(0)}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-line">
                    <div className={`h-full rounded-full ${r.rank === 1 ? "bg-term" : "bg-ink"}`} style={{ width: `${r.percent}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            {ranked.length > 1 && !tie && ranked[0].percent - ranked[1].percent < 5 && <p className="text-sm text-maroon">Selisih dengan peringkat dua kurang dari 5%. Coba cek lagi bobotnya, keputusannya masih tipis.</p>}
          </div>
        )}
        <p className="text-xs text-muted">Tersimpan otomatis di browser ini.</p>
      </div>
    </ToolLayout>
  );
}
