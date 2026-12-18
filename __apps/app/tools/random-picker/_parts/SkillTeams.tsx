"use client";

import { useMemo, useState } from "react";
import { Scale, Shuffle } from "lucide-react";
import { pill } from "@/components/CalcParts";
import CopyButton from "@/components/CopyButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { balanceBySkill, parseSkilled, type Skilled } from "@/lib/teams";

const sum = (t: Skilled[]) => t.reduce((s, p) => s + p.skill, 0);

export function SkillTeams() {
  const [text, setText] = useLocalStorage("picker-skill", "Andi 5\nBudi 4\nCitra 3\nDewi 2\nEko 4\nFajar 1\nGita 3\nHani 2");
  const [n, setN] = useLocalStorage("picker-skill-teams", 2);
  const [teams, setTeams] = useState<Skilled[][]>([]);
  const people = useMemo(() => parseSkilled(text), [text]);
  const sums = teams.map(sum);
  const gap = sums.length ? Math.max(...sums) - Math.min(...sums) : 0;
  const copy = teams.map((t, i) => `Tim ${i + 1} (${sum(t)}): ${t.map((p) => p.name).join(", ")}`).join("\n");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
      <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <label className="block text-sm">
          <span className="font-medium">Nama dan kemampuan (1-5)</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 font-mono text-sm focus:border-ink focus:outline-none" />
          <span className="text-muted">Satu orang per baris, angka di akhir. Tanpa angka dianggap 3. {people.length} orang.</span>
        </label>
        <div className="space-y-2">
          <p className="text-sm font-medium">Jumlah tim</p>
          <div className="flex flex-wrap gap-2">
            {[2, 3, 4, 5, 6].map((k) => (
              <button key={k} onClick={() => setN(k)} className={pill(n === k)}>
                {k} tim
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => setTeams(balanceBySkill(people, n))} disabled={people.length < n} className="btn-tool-solid w-full py-3">
          {teams.length ? <Shuffle size={16} /> : <Scale size={16} />} {teams.length ? "Susun ulang" : "Bagi tim"}
        </button>
      </div>

      <div className="min-w-0 space-y-3">
        {teams.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted">
                Selisih total kemampuan: <b className={gap <= 1 ? "text-term" : "text-ink"}>{gap}</b>
              </p>
              <CopyButton text={copy} label="Salin" className="btn-tool" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((t, i) => (
                <div key={i} className="rounded-xl border border-line bg-surface p-4">
                  <div className="mb-2 flex items-baseline justify-between">
                    <p className="font-semibold">Tim {i + 1}</p>
                    <p className="text-sm text-muted">
                      total {sums[i]} · rata-rata {(sums[i] / t.length).toFixed(1)}
                    </p>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {[...t]
                      .sort((a, b) => b.skill - a.skill)
                      .map((p) => (
                        <li key={p.name} className="flex justify-between">
                          <span>{p.name}</span>
                          <span className="tabular-nums text-muted">{p.skill}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
            Beri nilai 1-5 sesuai kemampuan tiap orang, lalu tekan Bagi tim. Total kemampuan tiap tim dibuat serapat mungkin dan jumlah anggotanya beda paling banyak satu.
          </p>
        )}
      </div>
    </div>
  );
}
