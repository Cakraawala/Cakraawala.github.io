"use client";
import { useEffect, useState, useRef } from "react";
import { Plus, X, Shuffle, Users, RefreshCw, Disc3, Hash, Coins, Dices, Scale } from "lucide-react";
import ToolTabs from "@/components/ToolTabs";
import { Coin, Dice, Numbers, Wheel } from "./_parts/Extras";
import { SkillTeams } from "./_parts/SkillTeams";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { distributeTeams, shuffle, type Gender, type Person } from "@/lib/teams";



const GENDER_CONFIG: Record<Gender, { label: string; color: string; bg: string; border: string }> = {
  M: { label: "Pria",   color: "text-blue-400",   bg: "bg-blue-400/10",   border: "border-blue-400/30" },
  F: { label: "Wanita", color: "text-pink-400",   bg: "bg-pink-400/10",   border: "border-pink-400/30" },
  X: { label: "Lainnya",color: "text-muted",       bg: "bg-ink/5",       border: "border-line" },
};

type Mode = "teams" | "pick";

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function NamesPicker() {
  const [people, setPeople] = useLocalStorage<Person[]>("picker-people", [{ id: "p0", name: "", gender: "M" }]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [mode, setMode] = useState<Mode>("teams");
  const [numTeams, setNumTeams] = useState(2);
  const [pickCount, setPickCount] = useState(1);
  const [result, setResult] = useState<Person[][] | null>(null);
  const [picked, setPicked] = useState<Person[] | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const valid = people.filter((p) => p.name.trim() !== "");

  const addPerson = () => {
    const newP = { id: uid(), name: "", gender: "M" as Gender };
    setPeople((prev) => [...prev, newP]);
    setTimeout(() => {
      inputRefs.current[people.length]?.focus();
    }, 50);
  };

  const removePerson = (id: string) => {
    setPeople((prev) => prev.filter((p) => p.id !== id));
  };

  const updatePerson = (id: string, field: keyof Person, value: string) => {
    setPeople((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const cycleGender = (id: string) => {
    setPeople((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const order: Gender[] = ["M", "F", "X"];
        const next = order[(order.indexOf(p.gender) + 1) % order.length];
        return { ...p, gender: next };
      })
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (idx === people.length - 1) addPerson();
      else inputRefs.current[idx + 1]?.focus();
    }
    if (e.key === "Backspace" && people[idx].name === "" && people.length > 1) {
      e.preventDefault();
      removePerson(people[idx].id);
      setTimeout(() => inputRefs.current[idx - 1]?.focus(), 50);
    }
  };

  const run = () => {
    const pool = valid;
    if (pool.length === 0) return;

    if (mode === "teams") {
      const teams = distributeTeams(pool, Math.min(numTeams, pool.length));
      setResult(teams);
      setPicked(null);
    } else {
      const n = Math.min(pickCount, pool.length);
      const shuffled = shuffle(pool).slice(0, n);
      setPicked(shuffled);
      setResult(null);
    }
  };

  /** One name per line (or comma). Prefix "P:" / "W:" to set gender, e.g. "W: Sari". */
  const importBulk = () => {
    const parsed = bulkText
      .split(/[\n,]/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const m = l.match(/^([PWLMFX])\s*[:.-]\s*(.+)$/i);
        const g = m ? m[1].toUpperCase() : "";
        const gender: Gender = g === "W" || g === "F" ? "F" : g === "P" || g === "L" || g === "M" ? "M" : g === "X" ? "X" : "M";
        return { id: uid(), name: m ? m[2] : l, gender };
      });
    if (!parsed.length) return;
    setPeople((prev) => [...prev.filter((p) => p.name.trim()), ...parsed]);
    setBulkText("");
    setBulkOpen(false);
  };

  const shareText = result
    ? result.map((t, i) => `*Tim ${i + 1}*\n${t.map((p) => `- ${p.name}`).join("\n")}`).join("\n\n")
    : picked
    ? `*Terpilih*\n${picked.map((p, i) => `${i + 1}. ${p.name}`).join("\n")}`
    : "";

  const TEAM_COLORS = [
    "border-blue-400/30 bg-blue-400/5",
    "border-violet-400/30 bg-violet-400/5",
    "border-emerald-400/30 bg-emerald-400/5",
    "border-amber-400/30 bg-amber-400/5",
    "border-pink-400/30 bg-pink-400/5",
    "border-cyan-400/30 bg-cyan-400/5",
    "border-orange-400/30 bg-orange-400/5",
    "border-rose-400/30 bg-rose-400/5",
  ];

  const genderStats = {
    M: valid.filter((p) => p.gender === "M").length,
    F: valid.filter((p) => p.gender === "F").length,
    X: valid.filter((p) => p.gender === "X").length,
  };

  return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Left - input */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">
                Daftar ({valid.length} orang)
              </p>
              {valid.length > 0 && (
                <div className="flex gap-2 text-[10px] text-muted">
                  {genderStats.M > 0 && <span className="text-blue-400">{genderStats.M} pria</span>}
                  {genderStats.F > 0 && <span className="text-pink-400">{genderStats.F} wanita</span>}
                  {genderStats.X > 0 && <span className="text-muted">{genderStats.X} lainnya</span>}
                </div>
              )}
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {people.map((p, idx) => {
                const g = GENDER_CONFIG[p.gender];
                return (
                  <div key={p.id} className="flex items-center gap-2">
                    <button
                      onClick={() => cycleGender(p.id)}
                      title="Klik untuk ganti gender"
                      className={`flex-shrink-0 w-8 h-8 rounded-lg border text-xs transition-all ${g.color} ${g.bg} ${g.border}`}
                    >
                      {p.gender}
                    </button>
                    <input
                      ref={(el) => { inputRefs.current[idx] = el; }}
                      type="text"
                      value={p.name}
                      onChange={(e) => updatePerson(p.id, "name", e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, idx)}
                      placeholder={`Orang ${idx + 1}`}
                      className="flex-1 bg-bg border border-line rounded-xl px-3 py-2 text-soft text-sm focus:outline-none focus:border-ink transition-colors placeholder:text-muted/70"
                    />
                    {people.length > 1 && (
                      <button
                        onClick={() => removePerson(p.id)}
                        className="flex-shrink-0 p-1.5 text-muted hover:text-red-400 transition-colors"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              onClick={addPerson}
              className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl border border-dashed border-line text-muted text-xs hover:text-soft hover:border-ink/40 transition-all"
            >
              <Plus size={13} /> Tambah orang (Enter)
            </button>

            <div className="flex flex-wrap gap-3 text-[11px]">
              <button onClick={() => setBulkOpen((o) => !o)} className="text-muted hover:text-maroon">
                {bulkOpen ? "tutup" : "+ tempel banyak nama"}
              </button>
              {valid.length > 0 && (
                <button
                  onClick={() => {
                    setPeople([{ id: uid(), name: "", gender: "M" }]);
                    setResult(null);
                    setPicked(null);
                  }}
                  className="text-muted hover:text-maroon"
                >
                  kosongkan daftar
                </button>
              )}
            </div>
            {bulkOpen && (
              <div className="space-y-2">
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  rows={5}
                  placeholder={"Satu nama per baris, atau pisahkan koma.\nAwali W: untuk wanita, P: untuk pria.\nW: Sari\nP: Budi"}
                  aria-label="Daftar nama"
                  className="w-full bg-bg border border-line px-3 py-2 text-sm focus:outline-none focus:border-ink"
                />
                <button onClick={importBulk} className="btn-tool py-2 px-3">
                  Tambahkan
                </button>
              </div>
            )}

            <p className="text-[10px] text-muted">
              Klik huruf gender [M/F/X] untuk mengganti · Enter untuk baris baru · daftar tersimpan otomatis
            </p>
          </div>

          {/* Right - settings */}
          <div className="space-y-5">
            {/* Mode */}
            <div>
              <p className="text-xs text-muted mb-3">Mode</p>
              <div className="grid grid-cols-2 gap-2">
                {(["teams", "pick"] as Mode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs transition-all ${
                      mode === m
                        ? "bg-ink border-ink text-bg"
                        : "bg-bg border-line text-muted hover:text-soft hover:border-ink/40"
                    }`}
                  >
                    {m === "teams" ? <Users size={14} /> : <Shuffle size={14} />}
                    {m === "teams" ? "Bagi Tim" : "Pick Acak"}
                  </button>
                ))}
              </div>
            </div>

            {mode === "teams" ? (
              <div>
                <p className="text-xs text-muted mb-2">
                  Jumlah tim
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setNumTeams((n) => Math.max(2, n - 1))}
                    className="w-9 h-9 rounded-xl bg-surface border border-line text-soft hover:border-ink/40 transition-colors text-lg"
                  >
                    −
                  </button>
                  <span className="text-3xl font-bold text-primary w-12 text-center">
                    {numTeams}
                  </span>
                  <button
                    onClick={() => setNumTeams((n) => Math.min(valid.length || 8, n + 1))}
                    className="w-9 h-9 rounded-xl bg-surface border border-line text-soft hover:border-ink/40 transition-colors text-lg"
                  >
                    +
                  </button>
                </div>
                {valid.length > 0 && (
                  <p className="text-[11px] text-muted mt-2">
                    ~{Math.ceil(valid.length / numTeams)} orang/tim · gender balanced
                  </p>
                )}
              </div>
            ) : (
              <div>
                <p className="text-xs text-muted mb-2">Ambil berapa orang?</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setPickCount((n) => Math.max(1, n - 1))}
                    className="w-9 h-9 rounded-xl bg-surface border border-line text-soft hover:border-ink/40 transition-colors text-lg"
                  >
                    −
                  </button>
                  <span className="text-3xl font-bold text-primary w-12 text-center">
                    {pickCount}
                  </span>
                  <button
                    onClick={() => setPickCount((n) => n + 1)}
                    className="w-9 h-9 rounded-xl bg-surface border border-line text-soft hover:border-ink/40 transition-colors text-lg"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={run}
              disabled={valid.length === 0}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary text-bg text-sm font-semibold hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RefreshCw size={15} />
              {mode === "teams" ? "Bagi tim" : "Acak sekarang"}
            </button>
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">{result.length} Tim terbentuk</p>
              <button
                onClick={run}
                className="flex items-center gap-1.5 text-[11px] text-muted hover:text-primary transition-colors"
              >
                <RefreshCw size={11} /> Acak ulang
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {result.map((team, i) => (
                <div
                  key={i}
                  className={`rounded-2xl border p-4 ${TEAM_COLORS[i % TEAM_COLORS.length]}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-soft font-semibold">
                      Tim {i + 1}
                    </p>
                    <span className="text-[10px] text-muted">
                      {team.length} orang
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {team.map((p, j) => {
                      const g = GENDER_CONFIG[p.gender];
                      return (
                        <div key={p.id} className="flex items-center gap-2">
                          <span className={`text-[10px] ${g.color} w-4`}>{p.gender}</span>
                          <span className="text-sm text-soft">{p.name}</span>
                          {j === 0 && (
                            <span className="ml-auto text-[9px] text-amber-400/60 border border-amber-400/20 px-1.5 py-0.5 rounded-md">
                              kapten
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {picked && (
          <div className="space-y-3">
            <p className="text-xs text-muted">Terpilih ({picked.length})</p>
            <div className="flex flex-wrap gap-3">
              {picked.map((p) => {
                const g = GENDER_CONFIG[p.gender];
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-2 px-4 py-3 rounded-2xl border ${g.bg} ${g.border}`}
                  >
                    <span className={`text-xs ${g.color}`}>{p.gender}</span>
                    <span className="text-sm text-soft font-medium">{p.name}</span>
                  </div>
                );
              })}
            </div>
            <button
              onClick={run}
              className="flex items-center gap-1.5 text-xs text-muted hover:text-primary transition-colors"
            >
              <RefreshCw size={12} /> Pick ulang
            </button>
          </div>
        )}

        {shareText && (
          <div className="flex flex-wrap items-center gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="btn-tool-solid py-2 px-3">
              Kirim hasil ke WA
            </a>
            <CopyButton text={shareText} label="Salin hasil" />
          </div>
        )}
      </div>
  );
}

const TABS = [
  { key: "nama", label: "Nama & tim", icon: Users },
  { key: "skill", label: "Tim per kemampuan", icon: Scale },
  { key: "roda", label: "Roda putar", icon: Disc3 },
  { key: "angka", label: "Angka", icon: Hash },
  { key: "koin", label: "Koin", icon: Coins },
  { key: "dadu", label: "Dadu", icon: Dices },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function RandomPickerPage() {
  const [tab, setTab] = useState<Tab>("nama");
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };
  return (
    <ToolLayout title="Random Picker">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih cara acak" />
        {tab === "nama" && <NamesPicker />}
        {tab === "skill" && <SkillTeams />}
        {tab === "roda" && <Wheel />}
        {tab === "angka" && <Numbers />}
        {tab === "koin" && <Coin />}
        {tab === "dadu" && <Dice />}
      </div>
    </ToolLayout>
  );
}
