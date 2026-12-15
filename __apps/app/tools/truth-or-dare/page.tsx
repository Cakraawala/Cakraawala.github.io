"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import ToolLayout from "@/components/ToolLayout";
import { Shuffle, SkipForward, RotateCcw, History, Users, PartyPopper } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";

interface TodItem {
    id: number;
    level: string;
    category: string[];
    type: "truth" | "dare";
    id_text: string;
    en: string;
}

interface TodData {
    truths: TodItem[];
    dares: TodItem[];
}

type Mode = "truth" | "dare" | "both";
type Lang = "id" | "en";

const LEVELS = ["easy", "embarrassing", "deep", "romance", "advanced", "fun", "friends", "physical"] as const;
type Level = (typeof LEVELS)[number];

/** truth & dare ids both run 1..150, so a card is identified by type + id */
const keyOf = (i: TodItem) => `${i.type}-${i.id}`;
const ADULT = "21+";

const LEVEL_LABELS: Record<Level | typeof ADULT, { label: string; color: string; bg: string }> = {
    "21+": { label: "21+", color: "text-rose-400", bg: "bg-rose-400/10 border-rose-400/30" },
    easy: { label: "Santai", color: "text-green-400", bg: "bg-green-400/10 border-green-400/30" },
    embarrassing: { label: "Memalukan", color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/30" },
    deep: { label: "Mendalam", color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/30" },
    romance: { label: "Romansa", color: "text-pink-400", bg: "bg-pink-400/10 border-pink-400/30" },
    advanced: { label: "Advanced", color: "text-red-400", bg: "bg-red-400/10 border-red-400/30" },
    fun: { label: "Fun", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/30" },
    friends: { label: "Pertemanan", color: "text-violet-400", bg: "bg-violet-400/10 border-violet-400/30" },
    physical: { label: "Fisik", color: "text-sky-400", bg: "bg-sky-400/10 border-sky-400/30" },
};

export default function TruthOrDarePage() {
    const [data, setData] = useState<TodData | null>(null);
    const [loading, setLoading] = useState(true);

    const [mode, setMode] = useState<Mode>("both");
    const [lang, setLang] = useState<Lang>("id");
    const [selectedLevels, setSelectedLevels] = useState<Level[]>([...LEVELS]);

    const [current, setCurrent] = useState<TodItem | null>(null);
    const [history, setHistory] = useState<TodItem[]>([]);
    const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
    const [loadError, setLoadError] = useState(false);
    const [adult, setAdult] = useState(false);
    const [playersText, setPlayersText] = useLocalStorage("tod-players", "");
    const [turn, setTurn] = useState(0);
    const players = useMemo(
        () => playersText.split(/[,\n]/).map((p) => p.trim()).filter(Boolean),
        [playersText]
    );
    const [flipping, setFlipping] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [counter, setCounter] = useState({ truth: 0, dare: 0 });

    useEffect(() => {
        fetch("/truth_or_dare.json")
            .then((r) => {
                if (!r.ok) throw new Error(String(r.status));
                return r.json();
            })
            .then((d: TodData) => setData(d))
            .catch(() => setLoadError(true))
            .finally(() => setLoading(false));
    }, []);

    const pool = useMemo(() => {
        if (!data) return [];
        const all = [...data.truths, ...data.dares];
        return all.filter((item) => {
            const matchMode = mode === "both" || item.type === mode;
            const matchLevel = item.level === ADULT ? adult : selectedLevels.includes(item.level as Level);
            return matchMode && matchLevel;
        });
    }, [data, mode, selectedLevels, adult]);

    const remaining = useMemo(() => pool.filter((i) => !usedIds.has(keyOf(i))), [pool, usedIds]);

    const draw = useCallback(
        (opts?: { type?: "truth" | "dare"; advanceTurn?: boolean }) => {
            if (flipping) return;
            const available = opts?.type ? remaining.filter((i) => i.type === opts.type) : remaining;
            if (available.length === 0) {
                // reset used
                setUsedIds(new Set());
                return;
            }
            const picked = available[Math.floor(Math.random() * available.length)];
            setFlipping(true);
            setTimeout(() => {
                setCurrent(picked);
                setUsedIds((prev) => new Set(prev).add(keyOf(picked)));
                setHistory((h) => [picked, ...h].slice(0, 20));
                setCounter((c) => ({
                    truth: picked.type === "truth" ? c.truth + 1 : c.truth,
                    dare: picked.type === "dare" ? c.dare + 1 : c.dare,
                }));
                if (opts?.advanceTurn) setTurn((t) => t + 1);
                setFlipping(false);
            }, 320);
        },
        [remaining, flipping]
    );

    const skip = () => {
        if (!current) return;
        draw({ type: mode === "both" ? undefined : mode }); // same player, new card
    };

    const reset = () => {
        setCurrent(null);
        setUsedIds(new Set());
        setHistory([]);
        setCounter({ truth: 0, dare: 0 });
        setTurn(0);
    };

    const toggleAdult = () => {
        if (!adult && !window.confirm("Kartu 21+ berisi pertanyaan/tantangan dewasa. Semua pemain sudah 21 tahun ke atas?")) return;
        setAdult((a) => !a);
        setCurrent(null);
    };

    const currentPlayer = players.length ? players[(turn - (current ? 1 : 0) + players.length * 1000) % players.length] : null;
    const nextPlayer = players.length ? players[turn % players.length] : null;

    const toggleLevel = (level: Level) => {
        setSelectedLevels((prev) =>
            prev.includes(level)
                ? prev.length > 1 ? prev.filter((l) => l !== level) : prev
                : [...prev, level]
        );
    };

    const levelInfo = current ? LEVEL_LABELS[current.level as Level | typeof ADULT] : null;
    const typeLabel = current?.type === "dare" ? "DARE" : "TRUTH";

    const exhausted = remaining.length === 0 && pool.length > 0;
    const progressPct = pool.length > 0 ? Math.round(((pool.length - remaining.length) / pool.length) * 100) : 0;

    return (
        <ToolLayout title="Truth Or Dare" description="Pertanyaan jujur atau tantangan seru untuk kamu dan teman.">
            <div className="max-w-2xl mx-auto space-y-5">
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : loadError ? (
                    <div className="border border-maroon text-maroon p-6 text-center text-sm">
                        Gagal memuat kartu. Cek koneksi lalu muat ulang halaman.
                    </div>
                ) : (
                    <>
                        {/* Settings */}
                        <div className="bg-surface rounded-xl p-4 border border-line space-y-4">
                            <div className="flex flex-wrap gap-4">
                                {/* Mode */}
                                <div>
                                    <p className="text-[10px] text-muted mb-2">Mode</p>
                                    <div className="flex gap-1.5">
                                        {([
                                            { k: "truth", label: "Truth" },
                                            { k: "dare", label: "Dare" },
                                            { k: "both", label: "Both" },
                                        ] as { k: Mode; label: string; }[]).map(({ k, label }) => (
                                            <button
                                                key={k}
                                                onClick={() => { setMode(k); setCurrent(null); }}
                                                className={`px-3 py-1.5 rounded-xl text-xs border transition-all flex items-center gap-1.5 ${mode === k
                                                    ? "bg-ink border-ink text-bg"
                                                    : "bg-bg border-line text-muted hover:border-ink/40 hover:text-soft"
                                                    }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Language */}
                                <div>
                                    <p className="text-[10px] text-muted mb-2">Bahasa</p>
                                    <div className="flex gap-1.5">
                                        {([{ k: "id", l: "Indonesia" }, { k: "en", l: "English" }] as { k: Lang; l: string }[]).map(({ k, l }) => (
                                            <button
                                                key={k}
                                                onClick={() => setLang(k)}
                                                className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${lang === k
                                                    ? "bg-ink border-ink text-bg"
                                                    : "bg-bg border-line text-muted hover:border-ink/40 hover:text-soft"
                                                    }`}
                                            >
                                                {l}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Level filter */}
                            <div>
                                <p className="text-[10px] text-muted mb-2">Kategori Level</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {LEVELS.map((level) => {
                                        const info = LEVEL_LABELS[level];
                                        const active = selectedLevels.includes(level);
                                        return (
                                            <button
                                                key={level}
                                                onClick={() => toggleLevel(level)}
                                                className={`px-2.5 py-1 rounded-full text-[11px] border transition-all flex items-center gap-1 ${active ? `${info.bg} ${info.color}` : "bg-bg border-line text-muted hover:text-ink"
                                                    }`}
                                            >
                                                {info.label}
                                            </button>
                                        );
                                    })}
                                    <button
                                        onClick={toggleAdult}
                                        aria-pressed={adult}
                                        className={`px-2.5 py-1 rounded-full text-[11px] border transition-all ${adult ? `${LEVEL_LABELS[ADULT].bg} ${LEVEL_LABELS[ADULT].color}` : "bg-bg border-dashed border-line text-muted hover:text-ink"}`}
                                    >
                                        {adult ? "21+ aktif" : "+ 21+"}
                                    </button>
                                </div>
                            </div>

                            {/* Players */}
                            <div>
                                <label htmlFor="tod-players" className="text-[10px] text-muted mb-2 flex items-center gap-1.5">
                                    <Users size={11} /> Pemain (opsional, pisahkan dengan koma) - giliran otomatis
                                </label>
                                <input
                                    id="tod-players"
                                    value={playersText}
                                    onChange={(e) => { setPlayersText(e.target.value); setTurn(0); }}
                                    placeholder="Andi, Budi, Citra"
                                    className="w-full bg-bg border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ink"
                                />
                            </div>
                        </div>

                        {/* Pool count + progress */}
                        <div className="flex items-center gap-3 text-xs text-muted">
                            <span>{pool.length} kartu tersedia</span>
                            <span>·</span>
                            <span className="text-primary">{remaining.length} belum dipakai</span>
                            {pool.length > 0 && (
                                <>
                                    <div className="flex-1 h-1 bg-line rounded-full overflow-hidden">
                                        <div className="h-full bg-primary transition-all" style={{ width: `${progressPct}%` }} />
                                    </div>
                                    <span>{progressPct}%</span>
                                </>
                            )}
                        </div>

                        {/* Main card */}
                        <div
                            className={`min-h-56 bg-surface rounded-2xl border border-line p-8 flex flex-col items-center justify-center text-center gap-4 transition-all duration-300 ${flipping ? "opacity-0 scale-95" : "opacity-100 scale-100"
                                } ${current?.type === "dare" ? "border-orange-400/20" : current?.type === "truth" ? "border-blue-400/20" : ""}`}
                        >
                            {current ? (
                                <>
                                    {/* Type + Level badge */}
                                    <div className="flex items-center gap-2 flex-wrap justify-center">
                                        <span
                                            className={`text-xs font-bold px-3 py-1 rounded-full border ${current.type === "dare"
                                                ? "text-orange-400 border-orange-400/30 bg-orange-400/10"
                                                : "text-blue-400 border-blue-400/30 bg-blue-400/10"
                                                }`}
                                        >
                                            {current.type === "dare" ? "" : ""} {typeLabel}
                                        </span>
                                        {levelInfo && (
                                            <span className={`text-xs px-2.5 py-1 rounded-full border ${levelInfo.bg} ${levelInfo.color}`}>
                                                {levelInfo.label}
                                            </span>
                                        )}
                                    </div>

                                    {currentPlayer && (
                                        <p className="font-mono text-xs text-muted">untuk <span className="text-ink font-bold">{currentPlayer}</span></p>
                                    )}
                                    {/* Question text */}
                                    <p className="text-soft text-xl font-medium leading-relaxed max-w-lg">
                                        {lang === "id" ? current.id_text : current.en}
                                    </p>

                                    {/* Card counter */}
                                    <p className="text-[11px] text-muted">#{current.type === "dare" ? "D" : "T"}{current.id}</p>
                                </>
                            ) : exhausted ? (
                                <div className="space-y-3 text-center">
                                    <PartyPopper size={32} className="mx-auto text-amber-700" />
                                    <p className="text-soft font-semibold">Kartunya habis.</p>
                                    <p className="text-muted text-sm">Total: {counter.truth} Truth, {counter.dare} Dare</p>
                                    <button
                                        onClick={reset}
                                        className="flex items-center gap-2 text-primary text-sm hover:opacity-80 transition-opacity mx-auto"
                                    >
                                        <RotateCcw size={14} /> Main lagi dari awal
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3 text-center">
                                    <p className="text-5xl mb-2"></p>
                                    <p className="text-muted text-sm">Tekan tombol di bawah untuk ambil kartu pertama.</p>
                                    <p className="text-xs text-muted">{pool.length} kartu siap dimainkan</p>
                                </div>
                            )}
                        </div>

                        {nextPlayer && (
                            <p className="text-center text-xs text-muted">
                                Giliran berikutnya: <span className="text-ink font-bold">{nextPlayer}</span>
                            </p>
                        )}
                        {/* Action buttons */}
                        {mode === "both" && (
                            <div className="grid grid-cols-2 gap-3">
                                {(["truth", "dare"] as const).map((t) => (
                                    <button
                                        key={t}
                                        onClick={() => draw({ type: t, advanceTurn: true })}
                                        disabled={flipping || !remaining.some((i) => i.type === t)}
                                        className={`py-3 rounded-2xl font-semibold text-sm border-2 transition-all disabled:opacity-40 active:scale-[0.98] ${t === "truth" ? "border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white" : "border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"}`}
                                    >
                                        Pilih {t === "truth" ? "Truth" : "Dare"}
                                    </button>
                                ))}
                            </div>
                        )}
                        <div className="flex gap-3">
                            <button
                                onClick={() => draw({ type: mode === "both" ? undefined : mode, advanceTurn: true })}
                                disabled={pool.length === 0 || flipping}
                                className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-semibold text-base transition-all ${!current
                                    ? "bg-primary text-white hover:opacity-90"
                                    : mode === "truth"
                                        ? "bg-blue-500 text-white hover:opacity-90"
                                        : mode === "dare"
                                            ? "bg-orange-500 text-white hover:opacity-90"
                                            : "bg-primary text-white hover:opacity-90"
                                    } disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]`}
                            >
                                <Shuffle size={18} />
                                {mode === "both" ? "Acak (Truth / Dare)" : !current ? "Ambil kartu" : mode === "truth" ? "Truth Berikutnya" : "Dare Berikutnya"}
                            </button>
                            {current && (
                                <button
                                    onClick={skip}
                                    disabled={flipping}
                                    className="px-4 py-4 rounded-2xl bg-surface border border-line text-muted hover:text-soft hover:border-ink/40 transition-all disabled:opacity-40"
                                    title="Skip kartu ini"
                                >
                                    <SkipForward size={18} />
                                </button>
                            )}
                        </div>

                        {/* Stats + history toggle */}
                        <div className="flex items-center justify-between">
                            <div className="flex gap-4 text-xs">
                                <span className="text-blue-400"> {counter.truth} Truth</span>
                                <span className="text-orange-400"> {counter.dare} Dare</span>
                            </div>
                            <div className="flex gap-2">
                                {(counter.truth + counter.dare) > 0 && (
                                    <button
                                        onClick={reset}
                                        className="flex items-center gap-1.5 text-xs text-muted hover:text-soft transition-colors"
                                    >
                                        <RotateCcw size={12} /> Reset
                                    </button>
                                )}
                                {history.length > 0 && (
                                    <button
                                        onClick={() => setShowHistory(!showHistory)}
                                        className="flex items-center gap-1.5 text-xs text-muted hover:text-soft transition-colors"
                                    >
                                        <History size={12} /> Riwayat ({history.length})
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* History */}
                        {showHistory && history.length > 0 && (
                            <div className="bg-surface rounded-xl border border-line overflow-hidden">
                                <div className="px-4 py-2.5 border-b border-line">
                                    <p className="text-xs text-muted">Riwayat kartu</p>
                                </div>
                                <div className="max-h-64 overflow-y-auto">
                                    {history.map((item, i) => (
                                        <div key={`${item.id}-${i}`} className="flex gap-3 px-4 py-3 border-b border-line/50 last:border-0 hover:bg-bg">
                                            <span
                                                className={`text-[10px] mt-0.5 flex-shrink-0 px-1.5 py-0.5 rounded border h-fit ${item.type === "dare"
                                                    ? "text-orange-400 border-orange-400/30"
                                                    : "text-blue-400 border-blue-400/30"
                                                    }`}
                                            >
                                                {item.type === "dare" ? "DARE" : "TRUTH"}
                                            </span>
                                            <p className="text-soft text-xs leading-relaxed">
                                                {lang === "id" ? item.id_text : item.en}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </ToolLayout>
    );
}
