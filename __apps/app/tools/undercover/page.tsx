"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import ToolLayout from "@/components/ToolLayout";
import { Plus, Minus, Play, Eye, RotateCcw, Shuffle, Shield, Ghost, User, Lock, Trophy, Timer } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";

interface UndercoverItem {
    id: number;
    penduduk: string;
    undercover: string;
    kategori: string;
}

interface UndercoverData {
    undercover: (UndercoverItem | UndercoverItem[])[];
}

function flattenWords(raw: (UndercoverItem | UndercoverItem[])[]): UndercoverItem[] {
    const result: UndercoverItem[] = [];
    for (const item of raw) {
        if (Array.isArray(item)) result.push(...item);
        else result.push(item);
    }
    return result;
}

type Role = "civilian" | "undercover" | "mrwhite";
type GamePhase = "setup" | "card-pick" | "playing";

interface Player {
    id: number;
    name: string;
    initials: string;
    role: Role;
    word: string;
    isEliminated?: boolean;
}

interface TarotCard {
    index: number;
    role: Role;
    word: string;
    pickedByPlayerIdx: number | null; // which player claimed it
}

function getInitials(name: string): string {
    return name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? "").join("").slice(0, 2);
}

function shuffleArr<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/** The dataset has ~35 inconsistent categories; group them into a few pickable buckets. */
const CATEGORY_GROUPS: Record<string, string[]> = {
    "Makanan & Minuman": ["Makanan", "Minuman", "Bumbu", "Buah", "Camilan", "Sayuran", "Bahan Makanan"],
    "Kuliner Nusantara": ["Kuliner Nusantara"],
    Hewan: ["Hewan"],
    "Alam & Cuaca": ["Alam", "Bencana", "Cuaca"],
    Benda: ["Benda", "Alat Musik", "Buku", "Media"],
    "Teknologi & Internet": ["Elektronik", "Aplikasi", "Teknologi", "Internet", "Internet & Gaming"],
    "Rumah Tangga": ["Rumah Tangga"],
    Tempat: ["Tempat"],
    Transportasi: ["Kendaraan", "Transportasi"],
    "Sekolah & Kerja": ["Sekolah & Kerja"],
    Profesi: ["Profesi"],
    Olahraga: ["Olahraga"],
    "Aktivitas & Hobi": ["Kegiatan", "Permainan", "Hobi"],
    "Film, Musik & Seni": ["Hiburan", "Seni", "Film & Musik"],
    "Budaya & Tradisi": ["Budaya & Tradisi"],
    "Tubuh & Kesehatan": ["Tubuh & Kesehatan"],
    Fashion: ["Pakaian", "Aksesoris", "Alas Kaki", "Kosmetik", "Fashion"],
    "Perasaan & Sifat": ["Ekspresi", "Perasaan & Sifat"],
    Abstrak: ["Konsep", "Abstrak", "Sains"],
};
function groupOf(kategori: string): string {
    const head = kategori.split("/")[0].trim().toLowerCase();
    for (const [g, list] of Object.entries(CATEGORY_GROUPS)) if (list.some((x) => x.toLowerCase() === head)) return g;
    return "Lainnya";
}
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

type Team = "civilian" | "infiltrator" | "mrwhite";
interface Winner {
    team: Team;
    reason: string;
}

/** Civilians win when no infiltrator is left; infiltrators win once only 2 players remain. */
function evaluateWin(ps: Player[]): Winner | null {
    const active = ps.filter((p) => !p.isEliminated);
    const infiltrators = active.filter((p) => p.role !== "civilian").length;
    if (infiltrators === 0) return { team: "civilian", reason: "Semua penyusup sudah tersingkir." };
    if (active.length <= 2) return { team: "infiltrator", reason: "Penyusup bertahan sampai tersisa 2 orang." };
    return null;
}

/** Card colors: civilian & undercover deliberately identical so a glance at the screen leaks nothing. */
const ROLE_COLORS: Record<Role, string> = {
    civilian: "from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400",
    undercover: "from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400",
    mrwhite: "from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400",
};

/** Colors once a role is revealed (elimination, end screen): each role distinct. */
const REVEAL_COLORS: Record<Role, string> = {
    civilian: "from-blue-500/20 to-blue-600/10 border-blue-500/40 text-blue-400",
    undercover: "from-amber-500/20 to-amber-600/10 border-amber-500/40 text-amber-400",
    mrwhite: "from-purple-500/20 to-purple-600/10 border-purple-500/40 text-purple-400",
};

const ROLE_LABEL: Record<Role, string> = {
    civilian: "Penduduk Sipil",
    undercover: "Undercover",
    mrwhite: "Mr. White",
};

const ROLE_ICONS: Record<Role, React.ElementType> = {
    civilian: User,
    undercover: Shield,
    mrwhite: Ghost,
};

const AVATAR_COLORS = [
    "bg-blue-500/20 border-blue-500/40 text-blue-400",
    "bg-violet-500/20 border-violet-500/40 text-violet-400",
    "bg-emerald-500/20 border-emerald-500/40 text-emerald-400",
    "bg-rose-500/20 border-rose-500/40 text-rose-400",
    "bg-amber-500/20 border-amber-500/40 text-amber-400",
    "bg-cyan-500/20 border-cyan-500/40 text-cyan-400",
    "bg-pink-500/20 border-pink-500/40 text-pink-400",
    "bg-lime-500/20 border-lime-500/40 text-lime-400",
    "bg-indigo-500/20 border-indigo-500/40 text-indigo-400",
    "bg-orange-500/20 border-orange-500/40 text-orange-400",
];

const USED_IDS_KEY = "undercover_used_ids";
function getUsedIds(): number[] {
    try { return JSON.parse(sessionStorage.getItem(USED_IDS_KEY) ?? "[]"); } catch { return []; }
}
function saveUsedIds(ids: number[]) {
    sessionStorage.setItem(USED_IDS_KEY, JSON.stringify(ids));
}

// ── Stepper component reused for all role counts ──────────────────────────────
function CountStepper({
    value, onDec, onInc, color = "text-soft", disabled = false,
}: { value: number; onDec: () => void; onInc: () => void; color?: string; disabled?: boolean }) {
    return (
        <div className="flex items-center gap-3">
            <button
                onClick={onDec}
                disabled={disabled}
                className="w-8 h-8 rounded-lg border border-line bg-bg flex items-center justify-center text-muted hover:text-soft hover:border-ink/40 transition-all disabled:opacity-30"
            >
                <Minus size={14} />
            </button>
            <span className={`font-bold text-lg w-6 text-center ${color}`}>{value}</span>
            <button
                onClick={onInc}
                disabled={disabled}
                className="w-8 h-8 rounded-lg border border-line bg-bg flex items-center justify-center text-muted hover:text-soft hover:border-ink/40 transition-all disabled:opacity-30"
            >
                <Plus size={14} />
            </button>
        </div>
    );
}

export default function Undercover() {
    const [words, setWords] = useState<UndercoverItem[]>([]);
    const [loading, setLoading] = useState(true);

    // Setup state
    const [playerCount, setPlayerCount] = useState(4);
    const [undercoverCount, setUndercoverCount] = useState(1);
    const [mrWhiteCount, setMrWhiteCount] = useState(0);
    const [names, setNames] = useState<string[]>(["", "", "", ""]);

    // Game state
    const [phase, setPhase] = useState<GamePhase>("setup");
    const [players, setPlayers] = useState<Player[]>([]);

    // Tarot card-pick state
    const [cards, setCards] = useState<TarotCard[]>([]);
    const [currentPickerIdx, setCurrentPickerIdx] = useState(0); // whose turn to pick
    const [selectedCardIdx, setSelectedCardIdx] = useState<number | null>(null); // card being viewed
    const [isRevealed, setIsRevealed] = useState(false); // card flipped open

    // Voting state
    const [isVotingMode, setIsVotingMode] = useState(false);
    const [confirmVotePlayer, setConfirmVotePlayer] = useState<Player | null>(null);
    const [revealedPlayer, setRevealedPlayer] = useState<Player | null>(null);

    // Result, scoring, timer, categories
    const [winner, setWinner] = useState<Winner | null>(null);
    const [mwGuess, setMwGuess] = useState("");
    const [scores, setScores] = useLocalStorage<Record<string, number>>("undercover-scores", {});
    const [timerLen, setTimerLen] = useState(90);
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [groups, setGroups] = useState<string[]>([]); // empty = all categories
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        if (timeLeft === null || timeLeft <= 0) return;
        const t = setTimeout(() => setTimeLeft((x) => (x === null ? x : x - 1)), 1000);
        return () => clearTimeout(t);
    }, [timeLeft]);

    const groupCounts = useMemo(() => {
        const c: Record<string, number> = {};
        words.forEach((w) => (c[groupOf(w.kategori)] = (c[groupOf(w.kategori)] ?? 0) + 1));
        return c;
    }, [words]);

    useEffect(() => {
        fetch("/undercover.json")
            .then((r) => {
                if (!r.ok) throw new Error(String(r.status));
                return r.json();
            })
            .then((d: UndercoverData) => setWords(flattenWords(d.undercover)))
            .catch(() => setLoadError(true))
            .finally(() => setLoading(false));
    }, []);

    // Keep names array in sync with playerCount
    useEffect(() => {
        setNames((prev) => {
            if (prev.length < playerCount) return [...prev, ...Array(playerCount - prev.length).fill("")];
            return prev.slice(0, playerCount);
        });
    }, [playerCount]);

    // ── Derived constraints ───────────────────────────────────────────────────
    // undercover + mrwhite ≤ floor(playerCount / 2)
    const maxSpecial = Math.floor(playerCount / 2);
    const civCount = playerCount - undercoverCount - mrWhiteCount;
    const isValidSetup = civCount >= 1 && undercoverCount >= 1;
    const allNamed = names.every((n) => n.trim().length > 0);

    function clampUndercover(uc: number, mw: number, total: number) {
        return Math.max(1, Math.min(uc, total - mw - 1)); // ensure at least 1 civ
    }
    function clampMrWhite(mw: number, uc: number, total: number) {
        return Math.max(0, Math.min(mw, total - uc - 1, maxSpecial - uc));
    }

    const handlePlayerCount = (next: number) => {
        const n = Math.min(10, Math.max(3, next));
        const newMax = Math.floor(n / 2);
        const uc = Math.max(1, Math.min(undercoverCount, newMax - mrWhiteCount, n - mrWhiteCount - 1));
        const mw = Math.max(0, Math.min(mrWhiteCount, newMax - uc, n - uc - 1));
        setPlayerCount(n);
        setUndercoverCount(uc);
        setMrWhiteCount(mw);
    };

    const handleUndercoverCount = (delta: number) => {
        const next = undercoverCount + delta;
        const uc = clampUndercover(next, mrWhiteCount, playerCount);
        // also clamp mrwhite if needed
        const mw = clampMrWhite(mrWhiteCount, uc, playerCount);
        setUndercoverCount(uc);
        setMrWhiteCount(mw);
    };

    const handleMrWhiteCount = (delta: number) => {
        const next = mrWhiteCount + delta;
        const mw = clampMrWhite(next, undercoverCount, playerCount);
        setMrWhiteCount(mw);
    };

    // ── Start Game → go to card-pick phase ───────────────────────────────────
    const startGame = useCallback(() => {
        if (words.length === 0 || !isValidSetup || !allNamed) return;

        const usedIds = getUsedIds();
        const inGroups = groups.length ? words.filter((w) => groups.includes(groupOf(w.kategori))) : words;
        const source = inGroups.length ? inGroups : words;
        const available = source.filter((item) => !usedIds.includes(item.id));
        const pool = available.length > 0 ? available : source;
        const picked = pool[Math.floor(Math.random() * pool.length)];
        const newUsed = available.length > 0 ? [...usedIds, picked.id] : [picked.id];
        saveUsedIds(newUsed);

        // Build roles list
        const roles: Role[] = [
            ...Array(civCount).fill("civilian" as Role),
            ...Array(undercoverCount).fill("undercover" as Role),
            ...Array(mrWhiteCount).fill("mrwhite" as Role),
        ];
        const shuffledRoles = shuffleArr(roles);

        // Build players (name order, roles are scrambled in cards)
        const builtPlayers: Player[] = names.map((name, i) => ({
            id: i,
            name: name.trim(),
            initials: getInitials(name),
            role: "civilian", // will be determined by card pick
            word: "",
        }));

        // Build tarot cards (one per player, shuffled - player picks which card = their role)
        const tarotCards: TarotCard[] = shuffledRoles.map((role, i) => ({
            index: i,
            role,
            word: role === "civilian" ? picked.penduduk : role === "undercover" ? picked.undercover : "",
            pickedByPlayerIdx: null,
        }));

        setPlayers(builtPlayers);
        setCards(tarotCards);
        setCurrentPickerIdx(0);
        setSelectedCardIdx(null);
        setIsRevealed(false);
        setIsVotingMode(false);
        setConfirmVotePlayer(null);
        setRevealedPlayer(null);
        setWinner(null);
        setMwGuess("");
        setTimeLeft(null);
        setPhase("card-pick");
    }, [words, groups, isValidSetup, allNamed, civCount, undercoverCount, mrWhiteCount, names]);

    // ── Card Pick: player selects a face-down card ────────────────────────────
    const handleCardSelect = (cardIdx: number) => {
        if (cards[cardIdx].pickedByPlayerIdx !== null) return; // already taken
        if (selectedCardIdx !== null) return; // already picking
        setSelectedCardIdx(cardIdx);
        setIsRevealed(false);
    };

    const handleReveal = () => {
        setIsRevealed(true);
    };

    const handleDoneViewing = () => {
        if (selectedCardIdx === null) return;

        // Assign this card's role to current picker
        const card = cards[selectedCardIdx];
        const updatedPlayers = players.map((p) => {
            if (p.id === currentPickerIdx) {
                return { ...p, role: card.role, word: card.word };
            }
            return p;
        });
        const updatedCards = cards.map((c) => {
            if (c.index === selectedCardIdx) return { ...c, pickedByPlayerIdx: currentPickerIdx };
            return c;
        });

        setPlayers(updatedPlayers);
        setCards(updatedCards);
        setSelectedCardIdx(null);
        setIsRevealed(false);

        if (currentPickerIdx < players.length - 1) {
            setCurrentPickerIdx((i) => i + 1);
        } else {
            // Randomize playing order
            setPlayers(shuffleArr(updatedPlayers));
            setPhase("playing");
        }
    };

    const resetGame = () => {
        setPhase("setup");
        setPlayers([]);
        setCards([]);
        setCurrentPickerIdx(0);
        setSelectedCardIdx(null);
        setIsRevealed(false);
        setIsVotingMode(false);
        setConfirmVotePlayer(null);
        setRevealedPlayer(null);
        setWinner(null);
        setMwGuess("");
        setTimeLeft(null);
    };

    const finish = (w: Winner, onlyIds?: number[]) => {
        setWinner(w);
        setIsVotingMode(false);
        setTimeLeft(null);
        const winners = players.filter((p) =>
            onlyIds ? onlyIds.includes(p.id) : w.team === "civilian" ? p.role === "civilian" : p.role !== "civilian"
        );
        setScores((s) => {
            const next = { ...s };
            winners.forEach((p) => (next[p.name] = (next[p.name] ?? 0) + (w.team === "mrwhite" ? 2 : 1)));
            return next;
        });
    };

    /** Close the reveal modal, then resolve Mr. White's guess and the win condition. */
    const continueAfterReveal = () => {
        const p = revealedPlayer;
        setRevealedPlayer(null);
        if (!p) return;
        if (p.role === "mrwhite") {
            const civWord = players.find((x) => x.role === "civilian")?.word ?? "";
            const guessed = mwGuess.trim() !== "" && norm(mwGuess) === norm(civWord);
            setMwGuess("");
            if (guessed) {
                finish({ team: "mrwhite", reason: `${p.name} (Mr. White) menebak kata "${civWord}" dengan benar.` }, [p.id]);
                return;
            }
        }
        const w = evaluateWin(players);
        if (w) finish(w);
    };

    // ── Loading ───────────────────────────────────────────────────────────────
    if (loading) {
        return (
            <ToolLayout title="Undercover" description="Game tebak penyusup untuk 3-10 orang. Cukup satu HP yang dioper.">
                <div className="flex items-center justify-center py-32">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
            </ToolLayout>
        );
    }

    if (loadError) {
        return (
            <ToolLayout title="Undercover" description="Game tebak penyusup untuk 3-10 orang. Cukup satu HP yang dioper.">
                <p className="border border-maroon text-maroon p-6 text-center text-sm">Gagal memuat daftar kata. Cek koneksi lalu muat ulang halaman.</p>
            </ToolLayout>
        );
    }

    // ── PHASE: PLAYING ────────────────────────────────────────────────────────
    if (phase === "playing") {
        const activeCivCount = players.filter((p) => p.role === "civilian" && !p.isEliminated).length;
        const activeUcCount = players.filter((p) => p.role === "undercover" && !p.isEliminated).length;
        const activeMwCount = players.filter((p) => p.role === "mrwhite" && !p.isEliminated).length;

        const handlePlayerClick = (player: Player) => {
            if (!isVotingMode || player.isEliminated) return;
            setConfirmVotePlayer(player);
        };

        return (
            <ToolLayout title="Undercover" description="Game tebak penyusup untuk 3-10 orang. Cukup satu HP yang dioper.">
                <div className="max-w-2xl mx-auto space-y-6">
                    {winner && (() => {
                        const civWord = players.find((p) => p.role === "civilian")?.word ?? "-";
                        const ucWord = players.find((p) => p.role === "undercover")?.word ?? "-";
                        const title = winner.team === "civilian" ? "Sipil menang" : winner.team === "mrwhite" ? "Mr. White menang" : "Penyusup menang";
                        return (
                            <div className="border-2 border-ink bg-surface p-5 space-y-4">
                                <div className="flex items-center gap-3">
                                    <Trophy size={22} className="text-maroon" />
                                    <div>
                                        <p className="text-xl font-bold">{title}</p>
                                        <p className="text-xs text-muted">{winner.reason}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-center">
                                    <div className="border border-blue-500/40 p-2">
                                        <p className="text-[10px] text-muted">Kata sipil</p>
                                        <p className="font-bold text-blue-400">{civWord}</p>
                                    </div>
                                    <div className="border border-amber-500/40 p-2">
                                        <p className="text-[10px] text-muted">Kata undercover</p>
                                        <p className="font-bold text-amber-400">{ucWord}</p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {players.map((p) => (
                                        <span key={p.id} className={`text-[11px] px-2 py-0.5 border bg-gradient-to-br ${REVEAL_COLORS[p.role]} ${p.isEliminated ? "opacity-60" : ""}`}>
                                            {p.name}: {ROLE_LABEL[p.role]}
                                        </span>
                                    ))}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button onClick={startGame} className="btn-tool-solid py-2 px-3">
                                        <Shuffle size={13} /> Ronde berikutnya
                                    </button>
                                    <button onClick={resetGame} className="btn-tool py-2 px-3">
                                        <RotateCcw size={13} /> Ubah setup
                                    </button>
                                </div>
                            </div>
                        );
                    })()}

                    {!winner && (
                        <div className="flex flex-wrap items-center gap-2 border border-line bg-surface p-3 text-xs">
                            <Timer size={14} />
                            <span className="text-muted">Timer diskusi</span>
                            {[60, 90, 120, 180].map((sec) => (
                                <button
                                    key={sec}
                                    onClick={() => {
                                        setTimerLen(sec);
                                        setTimeLeft(sec);
                                    }}
                                    className={`px-2 py-0.5 border ${timerLen === sec && timeLeft !== null ? "bg-ink text-bg border-ink" : "border-line hover:border-ink"}`}
                                >
                                    {sec}s
                                </button>
                            ))}
                            {timeLeft !== null && (
                                <span className={`ml-auto text-lg font-bold tabular-nums ${timeLeft <= 10 ? "text-maroon animate-pulse" : ""}`}>
                                    {timeLeft > 0 ? `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}` : "Waktu habis, saatnya vote"}
                                </span>
                            )}
                        </div>
                    )}

                    {!winner && (
                        <div className="rounded-lg border border-ink bg-surface p-4">
                            <p className="font-semibold">Giliran bicara</p>
                            <p className="text-sm text-muted mt-0.5">
                                Ikuti urutan di bawah. Tiap orang sebut satu petunjuk singkat tentang katanya, jangan terlalu jelas.
                            </p>
                        </div>
                    )}

                    <div className="space-y-2">
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-muted text-xs">Urutan giliran ({players.length} pemain)</p>
                            {!winner && <button
                                onClick={() => setIsVotingMode(!isVotingMode)}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 ${isVotingMode
                                    ? "bg-red-500/15 border-red-500/40 text-red-400 hover:bg-red-500/20"
                                    : "bg-ink border-ink text-bg hover:bg-accent"
                                    }`}
                            >
                                <Play size={12} className={isVotingMode ? "rotate-90" : ""} />
                                {isVotingMode ? "Batal voting" : "Mulai voting"}
                            </button>}
                        </div>

                        {isVotingMode && (
                            <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 text-xs text-red-400/90 mb-3 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-red-400 animate-ping flex-shrink-0" />
                                <span>Pilih orang yang dapat vote terbanyak.</span>
                            </div>
                        )}

                        <div className="space-y-2">
                            {players.map((p, i) => {
                                const RoleIcon = ROLE_ICONS[p.role];
                                const isClickable = isVotingMode && !p.isEliminated;
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        disabled={!isClickable}
                                        onClick={() => handlePlayerClick(p)}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left group
                                            ${p.isEliminated
                                                ? "bg-surface/40 border-line/20 opacity-50 cursor-not-allowed"
                                                : isClickable
                                                    ? "bg-surface hover:bg-red-500/5 border-line hover:border-red-500/30 cursor-pointer hover:-translate-y-0.5 hover:shadow-md"
                                                    : "bg-surface border-line cursor-default"
                                            }
                                        `}
                                    >
                                        <div className={`w-9 h-9 rounded-xl border flex items-center justify-center text-sm font-bold flex-shrink-0 ${AVATAR_COLORS[p.id % AVATAR_COLORS.length]}`}>
                                            {p.initials}
                                        </div>
                                        <span className={`text-soft text-sm font-medium ${p.isEliminated ? "line-through text-muted" : ""}`}>
                                            {p.name}
                                        </span>

                                        {p.isEliminated ? (
                                            <div className="ml-auto flex items-center gap-2">
                                                <span className={`text-[10px] px-2 py-0.5 rounded-lg border bg-gradient-to-br flex items-center gap-1.5 ${REVEAL_COLORS[p.role]}`}>
                                                    <RoleIcon size={10} />
                                                    {ROLE_LABEL[p.role]} {p.role !== 'mrwhite' && `("${p.word}")`}
                                                </span>
                                                <span className="text-red-400 text-xs font-semibold">Tersingkir</span>
                                            </div>
                                        ) : (
                                            <span className="ml-auto text-muted text-xs">
                                                {isVotingMode ? (
                                                    <span className="px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400 group-hover:bg-red-500/20 transition-all font-semibold text-xs">
                                                        Vote
                                                    </span>
                                                ) : (
                                                    `giliran ${i + 1}`
                                                )}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="rounded-xl border border-line bg-surface p-4">
                        <p className="text-muted text-xs mb-3">Peran tersisa</p>
                        <div className="flex flex-wrap gap-2">
                            <span className={`text-xs px-2 py-1 rounded-lg border transition-all ${activeCivCount === 0 ? "bg-muted/5 border-line/20 text-muted" : "bg-blue-500/10 border-blue-500/20 text-blue-400"
                                }`}>{activeCivCount}× Sipil Aktif</span>
                            <span className={`text-xs px-2 py-1 rounded-lg border transition-all ${activeUcCount === 0 ? "bg-muted/5 border-line/20 text-muted" : "bg-amber-500/10 border-amber-500/20 text-amber-400"
                                }`}>{activeUcCount}× Undercover Aktif</span>
                            {players.some(p => p.role === "mrwhite") && (
                                <span className={`text-xs px-2 py-1 rounded-lg border transition-all ${activeMwCount === 0 ? "bg-muted/5 border-line/20 text-muted" : "bg-purple-500/10 border-purple-500/20 text-purple-400"
                                    }`}>{activeMwCount}× Mr. White Aktif</span>
                            )}
                        </div>
                    </div>

                    <p className="text-sm text-muted">
                        Sipil menang kalau semua penyusup sudah keluar. Penyusup menang kalau pemain tinggal dua. Mr. White yang keluar boleh menebak kata sipil, dan kalau benar, dia yang menang.
                    </p>

                    <button onClick={resetGame} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-line text-muted text-sm hover:text-soft hover:border-ink/40 transition-all">
                        <RotateCcw size={14} /> Ulang dari setup
                    </button>
                </div>

                {/* Modal Konfirmasi Vote */}
                {confirmVotePlayer && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className="w-full max-w-sm rounded-2xl bg-surface border border-line p-6 space-y-6 shadow-xl animate-in fade-in zoom-in-95 duration-200">
                            <div className="text-center space-y-2">
                                <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-400">
                                    <Shield size={20} />
                                </div>
                                <h3 className="text-soft font-bold text-lg">Keluarkan {confirmVotePlayer.name}?</h3>
                                <p className="text-muted text-xs">
                                    Perannya langsung dibuka setelah ini.
                                </p>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setConfirmVotePlayer(null)}
                                    className="flex-1 py-2.5 rounded-xl border border-line text-muted text-xs hover:text-soft hover:bg-ink/5 transition-all"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={() => {
                                        const targetPlayer = confirmVotePlayer;
                                        setPlayers(prev => prev.map(p => p.id === targetPlayer.id ? { ...p, isEliminated: true } : p));
                                        setConfirmVotePlayer(null);
                                        setRevealedPlayer(targetPlayer);
                                    }}
                                    className="flex-1 py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs font-semibold hover:bg-red-500/25 transition-all"
                                >
                                    Ya, keluarkan
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal Reveal Peran */}
                {revealedPlayer && (() => {
                    const RoleIcon = ROLE_ICONS[revealedPlayer.role];
                    return (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
                            <div className="w-full max-w-md rounded-2xl bg-surface border border-line p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-center">
                                <div className="space-y-2">
                                    <p className="text-muted text-[10px] tracking-wider">Keluar dari permainan</p>
                                    <h3 className="text-2xl font-black text-soft">{revealedPlayer.name}</h3>
                                    
                                </div>

                                <div className={`py-6 px-4 rounded-xl border bg-gradient-to-br space-y-4 ${REVEAL_COLORS[revealedPlayer.role]}`}>
                                    <div className="flex items-center justify-center gap-2 text-sm tracking-wide opacity-80">
                                        <RoleIcon size={16} />
                                        <span>{ROLE_LABEL[revealedPlayer.role]}</span>
                                    </div>

                                    {revealedPlayer.role === "mrwhite" ? (
                                        <div className="space-y-3">
                                            <p className="text-xs opacity-80">Mr. White boleh menebak kata sipil satu kali.</p>
                                            <input
                                                autoFocus
                                                value={mwGuess}
                                                onChange={(e) => setMwGuess(e.target.value)}
                                                onKeyDown={(e) => e.key === "Enter" && continueAfterReveal()}
                                                placeholder="Tebakan Mr. White..."
                                                aria-label="Tebakan Mr. White"
                                                className="w-full bg-bg border border-line px-3 py-2 text-sm text-ink text-center focus:outline-none focus:border-ink"
                                            />
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            <p className="text-[10px] opacity-50">Kata Rahasia</p>
                                            <p className="text-3xl font-extrabold tracking-wide">{revealedPlayer.word}</p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={continueAfterReveal}
                                    className="w-full py-3 rounded-xl bg-ink text-bg hover:bg-accent font-semibold text-sm transition-colors"
                                >
                                    {revealedPlayer.role === "mrwhite" ? "Cek tebakan" : "Lanjut"}
                                </button>
                            </div>
                        </div>
                    );
                })()}
            </ToolLayout>
        );
    }

    // ── PHASE: CARD PICK ──────────────────────────────────────────────────────
    if (phase === "card-pick") {
        const currentPicker = players[currentPickerIdx];
        const avatarColor = AVATAR_COLORS[currentPickerIdx % AVATAR_COLORS.length];
        const pickedCard = selectedCardIdx !== null ? cards[selectedCardIdx] : null;
        const RoleIcon = pickedCard ? ROLE_ICONS[pickedCard.role] : null;

        // How many cards still available
        const remaining = cards.filter((c) => c.pickedByPlayerIdx === null).length;

        return (
            <ToolLayout title="Undercover" description="Game tebak penyusup untuk 3-10 orang. Cukup satu HP yang dioper.">
                <div className="max-w-xl mx-auto space-y-6">

                    {/* Progress header */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center font-bold text-sm ${avatarColor}`}>
                                {currentPicker.initials}
                            </div>
                            <div>
                                <p className="text-soft font-semibold text-sm">{currentPicker.name}</p>
                                <p className="text-muted text-xs">giliran ambil kartu</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-muted text-xs">{currentPickerIdx + 1} / {players.length}</p>
                            <p className="text-muted text-[10px] mt-0.5">{remaining} kartu tersisa</p>
                        </div>
                    </div>

                    {/* Progress bar */}
                    <div className="h-1 bg-line rounded-full overflow-hidden">
                        <div
                            className="h-full bg-primary rounded-full transition-all duration-500"
                            style={{ width: `${(currentPickerIdx / players.length) * 100}%` }}
                        />
                    </div>

                    {/* Instruction */}
                    {selectedCardIdx === null && (
                        <p className="text-center text-muted text-sm">
                            Giliran <span className="text-soft font-semibold">{currentPicker.name}</span>. Pilih satu kartu, jangan sampai dilihat yang lain.
                        </p>
                    )}

                    {/* Tarot card grid */}
                    {selectedCardIdx === null && (
                        <div className={`grid gap-3 ${playerCount <= 4 ? "grid-cols-4" : playerCount <= 6 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-4 sm:grid-cols-5"}`}>
                            {cards.map((card) => {
                                const taken = card.pickedByPlayerIdx !== null;
                                const takenByPlayer = taken ? players[card.pickedByPlayerIdx!] : null;
                                return (
                                    <button
                                        key={card.index}
                                        disabled={taken}
                                        onClick={() => handleCardSelect(card.index)}
                                        className={`
                                            relative aspect-[2/3] rounded-xl border flex flex-col items-center justify-center transition-all duration-200
                                            ${taken
                                                ? "border-line/30 bg-surface/30 opacity-40 cursor-not-allowed"
                                                : "border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5 hover:border-primary/60 hover:from-primary/20 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/10 cursor-pointer active:scale-95"
                                            }
                                        `}
                                    >
                                        {taken ? (
                                            <>
                                                <Lock size={14} className="text-muted mb-1" />
                                                <span className="text-[9px] text-muted">{takenByPlayer?.initials}</span>
                                            </>
                                        ) : (
                                            <>
                                                {/* Card back design */}
                                                <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                                                    <div className="absolute inset-2 rounded-lg border border-primary/20 flex items-center justify-center">
                                                        <span className="text-primary/20 text-2xl font-bold select-none">?</span>
                                                    </div>
                                                    {/* Subtle shimmer lines */}
                                                    <div className="absolute inset-0 opacity-5 bg-gradient-to-br from-white via-transparent to-transparent" />
                                                </div>
                                                <span className="relative text-primary/40 text-xs">{card.index + 1}</span>
                                            </>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {/* Card viewing modal */}
                    {selectedCardIdx !== null && pickedCard && (
                        <div className="rounded-2xl bg-surface border border-line p-6 space-y-5">
                            <div className="flex flex-col items-center gap-3">
                                <div className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-xl font-bold ${avatarColor}`}>
                                    {currentPicker.initials}
                                </div>
                                <div className="text-center">
                                    <p className="text-soft font-bold">{currentPicker.name}</p>
                                    <p className="text-muted text-xs mt-0.5">kartu #{selectedCardIdx + 1}</p>
                                </div>
                            </div>

                            {!isRevealed ? (
                                <button
                                    onClick={handleReveal}
                                    className="w-full py-4 rounded-xl bg-ink text-bg font-semibold text-sm flex items-center justify-center gap-2 hover:bg-accent transition-colors active:scale-95"
                                >
                                    <Eye size={16} />
                                    Lihat kartu
                                </button>
                            ) : (
                                <>
                                    {/* Revealed card */}
                                    <div className={`w-full rounded-xl bg-gradient-to-br border p-5 text-center space-y-3 ${ROLE_COLORS[pickedCard.role]}`}>

                                        {pickedCard.role === "mrwhite" ? (
                                            <>
                                                {RoleIcon && (
                                                    <div className="flex items-center justify-center gap-2 opacity-70">
                                                        <RoleIcon size={14} />
                                                        <span className="text-xs">{ROLE_LABEL[pickedCard.role]}</span>
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="text-5xl font-bold opacity-30">?</p>
                                                    <p className="text-xs opacity-80 mt-2">Kamu tidak dapat kata. Dengarkan petunjuk yang lain dan usahakan tidak ketahuan.</p>
                                                </div>
                                            </>
                                        ) : (
                                            <p className="text-3xl font-bold tracking-wide">{pickedCard.word}</p>
                                        )}
                                    </div>

                                    <button
                                        onClick={handleDoneViewing}
                                        className="w-full py-3 rounded-xl bg-ink text-bg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-accent transition-colors active:scale-95"
                                    >
                                        {currentPickerIdx < players.length - 1 ? (
                                            <>Tutup kartu, oper ke {players[currentPickerIdx + 1]?.name}</>
                                        ) : (
                                            <><Play size={14} /> Mulai main</>
                                        )}
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    <p className="text-center text-muted text-[11px]">
                        Tutup kartu dulu sebelum HP dioper.
                    </p>
                </div>
            </ToolLayout>
        );
    }

    // ── PHASE: SETUP ─────────────────────────────────────────────────────────
    const specialCount = undercoverCount + mrWhiteCount;

    return (
        <ToolLayout title="Undercover" description="Game tebak penyusup untuk 3-10 orang. Cukup satu HP yang dioper.">
            <div className="max-w-2xl mx-auto space-y-8">

                {/* How to play */}
                <div className="rounded-lg border border-line bg-surface p-5 space-y-3 text-sm">
                    <p className="font-semibold">Cara main</p>
                    <p className="text-muted">
                        Hampir semua pemain dapat kata yang sama, misalnya <b className="text-ink">Kopi</b>. Satu atau dua orang (Undercover) dapat kata yang mirip, misalnya{" "}
                        <b className="text-ink">Teh</b>, dan mereka tidak tahu kalau katanya beda. Mr. White tidak dapat kata sama sekali.
                    </p>
                    <p className="text-muted">
                        Gantian sebut satu petunjuk tentang katamu, lalu vote satu orang yang paling mencurigakan untuk keluar. Ulangi sampai ada yang menang.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 px-2 py-1 text-blue-400"><User size={13} /> Sipil: kata asli</span>
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 px-2 py-1 text-amber-400"><Shield size={13} /> Undercover: kata mirip</span>
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-purple-500/40 px-2 py-1 text-purple-400"><Ghost size={13} /> Mr. White: tanpa kata</span>
                    </div>
                </div>

                {/* Role config */}
                <div className="rounded-2xl border border-line bg-surface p-5 space-y-5">
                    <p className="text-muted text-xs">Konfigurasi pemain & peran</p>

                    {/* Total players */}
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-soft font-semibold text-sm">Total Pemain</p>
                            <p className="text-muted text-xs mt-0.5">3 – 10 orang</p>
                        </div>
                        <CountStepper
                            value={playerCount}
                            onDec={() => handlePlayerCount(playerCount - 1)}
                            onInc={() => handlePlayerCount(playerCount + 1)}
                        />
                    </div>

                    <div className="h-px bg-line" />

                    {/* Undercover */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                                <Shield size={12} className="text-amber-400" />
                            </div>
                            <div>
                                <p className="text-soft font-semibold text-sm">Undercover</p>
                                <p className="text-muted text-xs mt-0.5">Min 1</p>
                            </div>
                        </div>
                        <CountStepper
                            value={undercoverCount}
                            onDec={() => handleUndercoverCount(-1)}
                            onInc={() => handleUndercoverCount(+1)}
                            color="text-amber-400"
                        />
                    </div>

                    <div className="h-px bg-line" />

                    {/* Mr. White */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                                <Ghost size={12} className="text-purple-400" />
                            </div>
                            <div>
                                <p className="text-soft font-semibold text-sm">Mr. White</p>
                                <p className="text-muted text-xs mt-0.5">Tanpa kata, 0 = nonaktif</p>
                            </div>
                        </div>
                        <CountStepper
                            value={mrWhiteCount}
                            onDec={() => handleMrWhiteCount(-1)}
                            onInc={() => handleMrWhiteCount(+1)}
                            color="text-purple-400"
                        />
                    </div>

                    <div className="h-px bg-line" />

                    {/* Distribution preview */}
                    <div className="space-y-2">
                        {/* Special quota bar */}
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="text-muted">Kuota penyusup</span>
                            <span className={specialCount > maxSpecial ? "text-red-400" : "text-muted"}>
                                {specialCount} / {maxSpecial} maks
                            </span>
                        </div>
                        <div className="h-2 bg-line rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${specialCount > maxSpecial ? "bg-red-400" : specialCount === maxSpecial ? "bg-amber-400" : "bg-primary"}`}
                                style={{ width: `${Math.min(100, (specialCount / maxSpecial) * 100)}%` }}
                            />
                        </div>

                        {/* Chips */}
                        <div className={`flex flex-wrap gap-2 pt-1 ${!isValidSetup ? "opacity-60" : ""}`}>
                            <span className="text-xs px-2 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">{civCount}× Sipil</span>
                            <span className="text-xs px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">{undercoverCount}× Undercover</span>
                            {mrWhiteCount > 0 && <span className="text-xs px-2 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">{mrWhiteCount}× Mr. White</span>}
                            {!isValidSetup && (
                                <span className="text-xs px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                                    Minimal harus ada 1 sipil
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Word categories */}
                <div className="rounded-2xl border border-line bg-surface p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-soft font-semibold text-sm">Kategori Kata</p>
                        <p className="text-muted text-xs">{groups.length ? `${groups.reduce((a, g) => a + (groupCounts[g] ?? 0), 0)} pasang` : `semua (${words.length})`}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {Object.keys(CATEGORY_GROUPS).concat(groupCounts["Lainnya"] ? ["Lainnya"] : []).map((g) => {
                            const on = groups.includes(g);
                            return (
                                <button
                                    key={g}
                                    onClick={() => setGroups((prev) => (on ? prev.filter((x) => x !== g) : [...prev, g]))}
                                    aria-pressed={on}
                                    className={`px-2.5 py-1 text-[11px] border transition-colors ${on ? "bg-ink text-bg border-ink" : "border-line text-muted hover:border-ink"}`}
                                >
                                    {g} <span className="opacity-60">{groupCounts[g] ?? 0}</span>
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-[11px] text-muted">Tidak memilih apa pun = semua kategori.</p>
                </div>

                {/* Scoreboard */}
                {Object.keys(scores).length > 0 && (
                    <div className="rounded-2xl border border-line bg-surface p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <p className="text-soft font-semibold text-sm flex items-center gap-2"><Trophy size={14} /> Papan Skor</p>
                            <button onClick={() => setScores({})} className="text-[11px] text-muted hover:text-maroon">reset skor</button>
                        </div>
                        <ol className="space-y-1 text-sm">
                            {Object.entries(scores)
                                .sort((a, b) => b[1] - a[1])
                                .map(([name, pts], i) => (
                                    <li key={name} className="flex justify-between border-b border-line/60 last:border-0 py-1">
                                        <span>{i + 1}. {name}</span>
                                        <span className="font-bold tabular-nums">{pts}</span>
                                    </li>
                                ))}
                        </ol>
                        <p className="text-[11px] text-muted">Tim pemenang +1 per orang, Mr. White yang berhasil menebak +2.</p>
                    </div>
                )}

                {/* Player names */}
                <div className="rounded-2xl border border-line bg-surface p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-soft font-semibold text-sm">Nama Pemain</p>
                        <p className="text-muted text-xs">{playerCount} orang</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Array.from({ length: playerCount }).map((_, i) => (
                            <div key={i} className="relative">
                                <div className={`absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg border text-xs font-bold flex items-center justify-center flex-shrink-0 pointer-events-none ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                                    {names[i] ? getInitials(names[i]) : (i + 1)}
                                </div>
                                <input
                                    type="text"
                                    value={names[i] ?? ""}
                                    onChange={(e) => {
                                        const v = e.target.value;
                                        setNames((prev) => { const next = [...prev]; next[i] = v; return next; });
                                    }}
                                    placeholder={`Pemain ${i + 1}`}
                                    maxLength={20}
                                    className="w-full pl-12 pr-3 py-2.5 rounded-xl bg-bg border border-line text-soft text-sm focus:outline-none focus:border-ink placeholder:text-muted/70 transition-colors"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Start button */}
                <button
                    disabled={!isValidSetup || !allNamed}
                    onClick={startGame}
                    className={`w-full py-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 ${isValidSetup && allNamed
                        ? "bg-ink text-bg border border-ink hover:bg-accent active:scale-[0.98]"
                        : "bg-surface border border-line text-muted cursor-not-allowed"
                        }`}
                >
                    <Shuffle size={16} />
                    {!allNamed
                        ? "Isi nama semua pemain dulu"
                        : !isValidSetup
                            ? "Setup tidak valid"
                            : "Bagikan kartu"}
                </button>

                <p className="text-center text-muted text-[11px] pb-2">
                    Kata yang sudah keluar tidak akan muncul lagi selama tab ini masih terbuka.
                </p>
            </div>
        </ToolLayout>
    );
}
