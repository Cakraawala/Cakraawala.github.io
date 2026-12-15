"use client";
import { useState, useCallback, useEffect } from "react";
import { RefreshCw, Eye, EyeOff } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { cryptoInt } from "@/lib/random";

const CHARS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};
const SIMILAR = "0O1lI";

// Short, common Indonesian words (easy to type). ~268 words = ~8 bits of entropy per word.
const WORDS = (
  "air api angin awan bulan bintang batu bunga buku baju bola bantal bambu beras besi biru bukit burung cabai cahaya " +
  "cangkir cerita cermin cicak daun danau dapur darat debu delima detik dinding domba duri durian ekor elang embun emas " +
  "es gajah garam gelas gema gigi gitar gula gunung gurun hantu harimau hati hijau hujan hutan ikan ilmu intan istana " +
  "jagung jahe jalan jambu jari jaring jendela jeruk jingga juara kabut kaca kacang kain kaki kambing kamar kapal kapur " +
  "karang kartu kayu kebun kelapa kelinci kemeja kendi kertas kipas kopi kota kuda kuning kunci kupu lada laut lampu langit " +
  "layang lebah lemari lilin lima lingkar loket lontar madu mangga manis mata matahari meja merah merpati mimpi minyak " +
  "monyet mutiara nada naga nanas nasi nelayan nyala obor ombak orang pagar pagi pantai panah papan pasir payung pelangi " +
  "pena pensil perahu perak petir piring pisang pita pohon pulau pintu rambut rantai rasa rebana rembulan roda roti rumah " +
  "rumput rusa sabun sagu salju sambal sapi sarang sawah sayap sayur semut senja sepatu sepeda serigala siang singa sirih " +
  "sisir sungai surat susu tali taman tangga tanah tebu teh telur tembok tenda topi tikar timun tinta tomat tongkat " +
  "tujuh tulang ubi udang ular umbi unta untai urat usus wajan wangi warna wayang wortel yoyo zaitun zebra jati kemiri " +
  "kenari kerang kodok kompas kuali labu lumut lumpur meriam nangka padi pahat palu panci pepaya petak pucuk puncak rakit " +
  "ranting rotan salak sampan sauh selat serbuk sumur tahu tempe terang tiang timah tirai tunas tupai ulat waru " +
  "belimbing bawang cengkeh dahan gelombang jangkar kancil kemangi kerikil kumbang lereng merak muara nyiur pelita " +
  "rajawali rimba sabit samudra"
).split(" ");

type Mode = "chars" | "phrase";

/** Offline attack at 10^10 guesses/s (GPU rig), average = half the space. */
function crackTime(bits: number) {
  const sec = Math.pow(2, bits - 1) / 1e10;
  if (sec < 1) return "kurang dari 1 detik";
  const units: [number, string][] = [
    [60, "detik"],
    [60, "menit"],
    [24, "jam"],
    [365, "hari"],
    [1000, "tahun"],
    [1000, "ribu tahun"],
    [1000, "juta tahun"],
  ];
  let v = sec;
  for (const [div, name] of units) {
    if (v < div) return `${Math.round(v)} ${name}`;
    v /= div;
  }
  return "miliaran tahun+";
}

function strength(bits: number) {
  if (bits < 40) return { label: "Lemah", color: "bg-red-500", pct: 15 };
  if (bits < 60) return { label: "Sedang", color: "bg-amber-500", pct: 40 };
  if (bits < 80) return { label: "Kuat", color: "bg-blue-500", pct: 70 };
  return { label: "Sangat Kuat", color: "bg-emerald-500", pct: 100 };
}

export default function PasswordGeneratorPage() {
  const [mode, setMode] = useState<Mode>("chars");
  const [length, setLength] = useState(16);
  const [sets, setSets] = useState({ upper: true, lower: true, numbers: true, symbols: false });
  const [excludeSimilar, setExcludeSimilar] = useState(false);
  const [wordCount, setWordCount] = useState(8);
  const [separator, setSeparator] = useState("-");
  const [capitalize, setCapitalize] = useState(true);
  const [addNumber, setAddNumber] = useState(true);
  const [password, setPassword] = useState("");
  const [bits, setBits] = useState(0);
  const [show, setShow] = useState(true);
  const [history, setHistory] = useState<string[]>([]);

  const generate = useCallback(() => {
    let result = "";
    let entropy = 0;
    if (mode === "chars") {
      const strip = (s: string) => (excludeSimilar ? s.split("").filter((c) => !SIMILAR.includes(c)).join("") : s);
      const active = (Object.keys(sets) as (keyof typeof sets)[]).filter((k) => sets[k]).map((k) => strip(CHARS[k]));
      const pool = active.join("");
      // one guaranteed char from each selected set, the rest from the whole pool, then shuffle
      const chars = active.map((s) => s[cryptoInt(s.length)]);
      while (chars.length < length) chars.push(pool[cryptoInt(pool.length)]);
      for (let i = chars.length - 1; i > 0; i--) {
        const j = cryptoInt(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
      }
      result = chars.slice(0, length).join("");
      entropy = length * Math.log2(pool.length);
    } else {
      const words = Array.from({ length: wordCount }, () => {
        const w = WORDS[cryptoInt(WORDS.length)];
        return capitalize ? w[0].toUpperCase() + w.slice(1) : w;
      });
      if (addNumber) words.push(String(cryptoInt(100)));
      result = words.join(separator);
      entropy = wordCount * Math.log2(WORDS.length) + (addNumber ? Math.log2(100) : 0);
    }
    setPassword(result);
    setBits(entropy);
    setHistory((h) => [result, ...h].slice(0, 5));
  }, [mode, length, sets, excludeSimilar, wordCount, separator, capitalize, addNumber]);

  useEffect(() => {
    generate();
  }, [generate]);

  const toggleSet = (k: keyof typeof sets) =>
    setSets((s) => {
      const next = { ...s, [k]: !s[k] };
      return Object.values(next).some(Boolean) ? next : s; // keep at least one
    });

  const st = strength(bits);
  const optBtn = (on: boolean) =>
    `flex items-center gap-2.5 p-3 border text-left transition-colors text-xs font-mono ${on ? "bg-ink text-bg border-ink" : "bg-bg border-line text-muted hover:border-ink/40 hover:text-soft"}`;

  return (
    <ToolLayout title="Password Generator" description="Password acak atau passphrase yang gampang diingat, dengan estimasi entropi dan waktu crack.">
      <div className="max-w-xl mx-auto space-y-5">
        <div className="flex gap-2 font-mono text-xs uppercase">
          {(["chars", "phrase"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`px-3 py-1.5 border border-ink transition-colors ${mode === m ? "bg-ink text-bg" : "hover:bg-ink hover:text-bg"}`}>
              {m === "chars" ? "Karakter acak" : "Passphrase"}
            </button>
          ))}
        </div>

        <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <input
              type={show ? "text" : "password"}
              value={password}
              readOnly
              aria-label="Password"
              className="flex-1 min-w-0 bg-bg border border-line rounded-xl px-4 py-3 text-soft text-lg font-mono focus:outline-none tracking-wider"
            />
            <button onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan" : "Tampilkan"} className="p-3 border border-line text-muted hover:text-soft hover:border-ink/40 transition-colors">
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <CopyButton text={password} className="p-3 border border-line" size={16} />
            <button onClick={generate} aria-label="Generate ulang" className="p-3 border border-line text-muted hover:text-soft hover:border-ink/40 transition-colors">
              <RefreshCw size={16} />
            </button>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2 text-xs font-mono">
              <span className="text-muted">
                {st.label} · {Math.round(bits)} bit entropi
              </span>
              <span className="text-soft">crack: ~{crackTime(bits)}</span>
            </div>
            <div className="h-1.5 bg-bg overflow-hidden">
              <div className={`h-full transition-all duration-500 ${st.color}`} style={{ width: `${st.pct}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-muted">Estimasi serangan offline 10 miliar tebakan/detik. Target aman: 80 bit ke atas.</p>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-2xl p-5 space-y-5">
          {mode === "chars" ? (
            <>
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label htmlFor="pw-len" className="text-xs text-muted font-mono">Panjang</label>
                  <span className="text-lg font-mono font-bold">{length}</span>
                </div>
                <input id="pw-len" type="range" min={6} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full accent-[#111] cursor-pointer" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["upper", "Huruf besar (A-Z)"],
                    ["lower", "Huruf kecil (a-z)"],
                    ["numbers", "Angka (0-9)"],
                    ["symbols", "Simbol (!@#...)"],
                  ] as const
                ).map(([k, label]) => (
                  <button key={k} onClick={() => toggleSet(k)} aria-pressed={sets[k]} className={optBtn(sets[k])}>
                    {sets[k] ? "■" : "□"} {label}
                  </button>
                ))}
              </div>
              <button onClick={() => setExcludeSimilar(!excludeSimilar)} aria-pressed={excludeSimilar} className={`${optBtn(excludeSimilar)} w-full`}>
                {excludeSimilar ? "■" : "□"} Hilangkan karakter mirip (0, O, 1, l, I)
              </button>
            </>
          ) : (
            <>
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label htmlFor="pw-words" className="text-xs text-muted font-mono">Jumlah kata</label>
                  <span className="text-lg font-mono font-bold">{wordCount}</span>
                </div>
                <input id="pw-words" type="range" min={4} max={12} value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))} className="w-full accent-[#111] cursor-pointer" />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-muted">pemisah:</span>
                {["-", ".", "_", " ", ""].map((s) => (
                  <button key={s || "none"} onClick={() => setSeparator(s)} className={`px-2.5 py-1 border ${separator === s ? "bg-ink text-bg border-ink" : "border-line text-muted hover:border-ink"}`}>
                    {s === " " ? "spasi" : s === "" ? "tanpa" : s}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setCapitalize(!capitalize)} aria-pressed={capitalize} className={optBtn(capitalize)}>
                  {capitalize ? "■" : "□"} Huruf awal besar
                </button>
                <button onClick={() => setAddNumber(!addNumber)} aria-pressed={addNumber} className={optBtn(addNumber)}>
                  {addNumber ? "■" : "□"} Tambah angka
                </button>
              </div>
              <p className="text-[11px] text-muted">Lebih gampang diingat, tapi tiap kata cuma ~8 bit (daftar {WORDS.length} kata). Pakai 9+ kata untuk mencapai 80 bit.</p>
            </>
          )}
        </div>

        {history.length > 1 && (
          <div className="bg-surface border border-line rounded-2xl p-5">
            <p className="text-xs text-muted font-mono mb-3">Riwayat (hanya di tab ini, tidak disimpan)</p>
            <div className="space-y-2">
              {history.slice(1).map((pw, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-soft truncate">{show ? pw : "•".repeat(Math.min(pw.length, 24))}</span>
                  <CopyButton text={pw} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
