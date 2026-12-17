"use client";

import { useEffect, useState } from "react";
import { Droplets, Flame, Moon, Scale } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import NumberField from "@/components/NumberField";
import { Big, CalcGrid, Panel, Rows, Warn, pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { num } from "@/lib/jualan";
import {
  ACTIVITY,
  BMI_BANDS,
  bedtimesFor,
  bmi,
  bmiBand,
  bmr,
  calorieGoals,
  hhmm,
  normalWeight,
  parseHHMM,
  tdee,
  wakeTimesFrom,
  water,
  type Activity,
  type BmiStandard,
  type Sex,
} from "@/lib/kesehatan";

const TABS = [
  { key: "bmi", label: "BMI", icon: Scale },
  { key: "kalori", label: "Kalori harian", icon: Flame },
  { key: "air", label: "Air minum", icon: Droplets },
  { key: "tidur", label: "Jam tidur", icon: Moon },
] as const;
type Tab = (typeof TABS)[number]["key"];

/** Body data is shared by every tab and kept only in this browser. */
const BODY = { sex: "pria" as Sex, kg: "", cm: "", age: "", act: "ringan" as Activity, std: "kemenkes" as BmiStandard, exercise: "30", hot: false, wake: "06:00", bed: "23:00" };
type Body = typeof BODY;
type P = { b: Body; set: (p: Partial<Body>) => void };

const fmt = (n: number, d = 0) => n.toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: d });
const Empty = () => <p className="rounded-xl border border-dashed border-line p-8 text-center text-muted">Isi data di sebelah untuk melihat hasilnya.</p>;

function SexPick({ b, set }: P) {
  return (
    <div className="flex gap-2">
      {(["pria", "wanita"] as const).map((s) => (
        <button key={s} onClick={() => set({ sex: s })} className={pill(b.sex === s)}>
          {s === "pria" ? "Pria" : "Wanita"}
        </button>
      ))}
    </div>
  );
}

function BmiTab({ b, set }: P) {
  const v = bmi(num(b.kg), num(b.cm));
  const band = Number.isFinite(v) ? bmiBand(v, b.std) : null;
  const [lo, hi] = num(b.cm) > 0 ? normalWeight(num(b.cm), b.std) : [0, 0];
  return (
    <CalcGrid>
      <Panel>
        <NumberField label="Berat badan" kind="decimal" suffix="kg" value={b.kg} onChange={(x) => set({ kg: x })} />
        <NumberField label="Tinggi badan" kind="decimal" suffix="cm" value={b.cm} onChange={(x) => set({ cm: x })} />
        <div className="space-y-1 text-sm">
          <p className="text-muted">Acuan kategori</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => set({ std: "kemenkes" })} className={pill(b.std === "kemenkes")}>
              Kemenkes RI
            </button>
            <button onClick={() => set({ std: "who" })} className={pill(b.std === "who")}>
              WHO internasional
            </button>
          </div>
        </div>
      </Panel>
      <div className="space-y-4">
        {band ? (
          <>
            <Big label="Indeks massa tubuh" value={fmt(v, 1)} sub={band.label} tone={band.tone === "good" ? "good" : band.tone === "bad" ? "bad" : undefined} />
            <Rows
              rows={[
                ["Berat normal untuk tinggimu", `${fmt(lo, 1)} - ${fmt(hi, 1)} kg`],
                ...(num(b.kg) > hi ? [["Selisih ke batas atas", `${fmt(num(b.kg) - hi, 1)} kg`, true] as [string, string, boolean]] : []),
                ...(num(b.kg) < lo ? [["Selisih ke batas bawah", `${fmt(lo - num(b.kg), 1)} kg`] as [string, string]] : []),
              ]}
            />
            <div className="rounded-xl border border-line bg-surface p-4 text-sm">
              <p className="mb-2 font-medium">Kategori ({b.std === "kemenkes" ? "Kemenkes RI" : "WHO"})</p>
              {BMI_BANDS[b.std].map((x, i, all) => {
                const from = i === 0 ? null : all[i - 1].max;
                const range = from === null ? `< ${fmt(x.max, 1)}` : x.max === Infinity ? `>= ${fmt(from, 1)}` : `${fmt(from, 1)} - ${fmt(x.max - 0.1, 1)}`;
                return (
                  <div key={x.label} className={`flex justify-between py-1 ${x === band ? "font-semibold" : "text-muted"}`}>
                    <span>{x.label}</span>
                    <span className="tabular-nums">{range}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted">BMI tidak membedakan otot dan lemak, dan tidak berlaku untuk anak, ibu hamil, atau atlet berotot.</p>
          </>
        ) : (
          <Empty />
        )}
      </div>
    </CalcGrid>
  );
}

function KaloriTab({ b, set }: P) {
  const base = bmr(b.sex, num(b.kg), num(b.cm), num(b.age));
  const total = Number.isFinite(base) ? tdee(base, b.act) : NaN;
  const g = Number.isFinite(total) ? calorieGoals(total, b.sex) : null;
  const row = (label: string, x: { kcal: number; floored: boolean }, minus?: boolean): [string, string, boolean?] => [label, `${fmt(x.kcal)} kkal${x.floored ? " (batas bawah)" : ""}`, minus];
  return (
    <CalcGrid>
      <Panel>
        <SexPick b={b} set={set} />
        <NumberField label="Umur" kind="int" suffix="tahun" value={b.age} onChange={(x) => set({ age: x })} />
        <NumberField label="Berat badan" kind="decimal" suffix="kg" value={b.kg} onChange={(x) => set({ kg: x })} />
        <NumberField label="Tinggi badan" kind="decimal" suffix="cm" value={b.cm} onChange={(x) => set({ cm: x })} />
        <div className="space-y-2 text-sm">
          <p className="text-muted">Aktivitas</p>
          {ACTIVITY.map((a) => (
            <label key={a.key} className="flex items-center gap-2">
              <input type="radio" name="act" checked={b.act === a.key} onChange={() => set({ act: a.key })} />
              {a.label}
            </label>
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        {g ? (
          <>
            <Big label="Kebutuhan kalori harian (TDEE)" value={`${fmt(total)} kkal`} sub={`BMR ${fmt(base)} kkal (energi yang dipakai tubuh saat diam seharian)`} />
            <Rows
              rows={[
                row("Turun sekitar 0,5 kg per minggu", g.lose05, true),
                row("Turun sekitar 0,25 kg per minggu", g.lose025, true),
                row("Pertahankan berat", g.keep),
                row("Naik sekitar 0,25 kg per minggu", g.gain025),
                row("Naik sekitar 0,5 kg per minggu", g.gain05),
              ]}
            />
            {(g.lose05.floored || g.lose025.floored) && (
              <Warn>Target turun berat ditahan di {fmt(g.floor)} kkal. Makan di bawah itu tanpa pengawasan dokter atau ahli gizi tidak disarankan.</Warn>
            )}
            <p className="text-xs text-muted">Rumus Mifflin-St Jeor. Hasil asli bisa beda 10% atau lebih tergantung tubuh dan kondisi kesehatan.</p>
          </>
        ) : (
          <Empty />
        )}
      </div>
    </CalcGrid>
  );
}

function AirTab({ b, set }: P) {
  const [lo, hi] = water(num(b.kg), num(b.exercise), b.hot);
  return (
    <CalcGrid>
      <Panel>
        <NumberField label="Berat badan" kind="decimal" suffix="kg" value={b.kg} onChange={(x) => set({ kg: x })} />
        <NumberField label="Olahraga hari ini" kind="int" suffix="menit" value={b.exercise} onChange={(x) => set({ exercise: x })} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={b.hot} onChange={(e) => set({ hot: e.target.checked })} />
          Cuaca panas atau banyak berkeringat
        </label>
      </Panel>
      <div className="space-y-4">
        {Number.isFinite(lo) ? (
          <>
            <Big label="Air minum per hari" value={`${fmt(lo / 1000, 1)} - ${fmt(hi / 1000, 1)} liter`} sub={`Sekitar ${Math.round(lo / 250)}-${Math.round(hi / 250)} gelas ukuran 250 ml`} />
            <p className="text-sm text-muted">
              Termasuk air dari makanan berkuah dan buah. Tanda cukup minum yang gampang dicek: air kencing berwarna kuning muda.
            </p>
            <p className="text-xs text-muted">Patokan umum 30-35 ml per kg berat badan. Penderita penyakit ginjal atau jantung sebaiknya ikut anjuran dokter.</p>
          </>
        ) : (
          <Empty />
        )}
      </div>
    </CalcGrid>
  );
}

function TidurTab({ b, set }: P) {
  const wake = parseHHMM(b.wake);
  const bed = parseHHMM(b.bed);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const d = new Date();
    setNow(d.getHours() * 60 + d.getMinutes());
  }, []);
  const times = (list: { cycles: number; at: number }[], best: number) => (
    <div className="grid grid-cols-3 gap-2">
      {list.map((x) => (
        <div key={x.cycles} className={`rounded-lg border p-3 text-center ${x.cycles === best ? "border-ink bg-surface" : "border-line"}`}>
          <p className="text-2xl font-bold tabular-nums">{hhmm(x.at)}</p>
          <p className="text-xs text-muted">
            {x.cycles} siklus, {fmt((x.cycles * 90) / 60, 1)} jam
          </p>
        </div>
      ))}
    </div>
  );
  const timeInput = (label: string, k: "wake" | "bed") => (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input type="time" value={b[k]} onChange={(e) => set({ [k]: e.target.value })} className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2 text-lg tabular-nums focus:border-ink focus:outline-none" />
    </label>
  );
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Panel>
        {timeInput("Mau bangun jam", "wake")}
        {wake !== null && (
          <>
            <p className="text-sm">Coba mulai tidur jam:</p>
            {times(bedtimesFor(wake), 5)}
          </>
        )}
      </Panel>
      <Panel>
        {timeInput("Kalau tidur jam", "bed")}
        <button onClick={() => now !== null && set({ bed: hhmm(now) })} className="btn-tool">
          Pakai jam sekarang
        </button>
        {bed !== null && (
          <>
            <p className="text-sm">Bangun jam berikut supaya tidak di tengah siklus:</p>
            {times(wakeTimesFrom(bed), 5)}
          </>
        )}
      </Panel>
      <p className="text-xs text-muted">
        Satu siklus tidur rata-rata 90 menit, ditambah sekitar 15 menit untuk tertidur. Panjang siklus tiap orang berbeda. Orang dewasa umumnya butuh 7-9 jam tidur.
      </p>
    </div>
  );
}

export default function KalkulatorKesehatanPage() {
  const [tab, setTab] = useState<Tab>("bmi");
  const [v, setV] = useLocalStorage<Body>("kalkulator-kesehatan", BODY);
  const b = { ...BODY, ...v };
  const set = (p: Partial<Body>) => setV((x) => ({ ...BODY, ...x, ...p }));
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };
  return (
    <ToolLayout title="Kalkulator Kesehatan">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih hitungan" />
        {tab === "bmi" && <BmiTab b={b} set={set} />}
        {tab === "kalori" && <KaloriTab b={b} set={set} />}
        {tab === "air" && <AirTab b={b} set={set} />}
        {tab === "tidur" && <TidurTab b={b} set={set} />}
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Ini perkiraan umum untuk orang dewasa sehat, bukan nasihat medis. Untuk diet, kehamilan, atau kondisi kesehatan tertentu, tanyakan ke dokter atau ahli gizi. Data yang kamu isi hanya tersimpan di browser ini.
        </p>
      </div>
    </ToolLayout>
  );
}
