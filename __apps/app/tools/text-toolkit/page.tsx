"use client";
import { useEffect, useMemo, useState } from "react";
import { AtSign, CaseSensitive, Eraser, Link2, ListOrdered, ScanText, TextQuote, Trash2, Undo2, ArrowUp, Hash } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import CopyButton from "@/components/CopyButton";
import { pill } from "@/components/CalcParts";
import { fmtNum } from "@/lib/format";
import {
  emailProblem,
  emailSuggestion,
  extractEmails,
  inspectChars,
  invisibleCount,
  lineOp,
  lorem,
  minutesLabel,
  reverseText,
  slugify,
  stats,
  tidy,
  toCase,
  topWords,
  type CaseKind,
  type LineOp,
  type TidyOp,
} from "@/lib/text";

const TABS = [
  { key: "hitung", label: "Hitung", icon: Hash },
  { key: "huruf", label: "Ubah huruf", icon: CaseSensitive },
  { key: "baris", label: "Baris", icon: ListOrdered },
  { key: "rapikan", label: "Rapikan", icon: Eraser },
  { key: "slug", label: "Slug", icon: Link2 },
  { key: "lorem", label: "Lorem ipsum", icon: TextQuote },
  { key: "email", label: "Cek email", icon: AtSign },
  { key: "karakter", label: "Karakter", icon: ScanText },
] as const;
type Tab = (typeof TABS)[number]["key"];

const CASES: [CaseKind, string][] = [
  ["upper", "HURUF BESAR"],
  ["lower", "huruf kecil"],
  ["title", "Judul Tiap Kata"],
  ["sentence", "Awal kalimat"],
  ["toggle", "bALIK bESAR kECIL"],
  ["camel", "camelCase"],
  ["pascal", "PascalCase"],
  ["snake", "snake_case"],
  ["kebab", "kebab-case"],
  ["constant", "CONSTANT_CASE"],
  ["dot", "dot.case"],
];

const LINE_OPS: [LineOp, string][] = [
  ["sortAsc", "Urutkan A-Z"],
  ["sortDesc", "Urutkan Z-A"],
  ["sortNum", "Urutkan angka"],
  ["sortLen", "Urutkan panjang"],
  ["unique", "Hapus duplikat"],
  ["uniqueCi", "Hapus duplikat (abaikan huruf besar)"],
  ["dupesOnly", "Tampilkan yang dobel"],
  ["removeEmpty", "Hapus baris kosong"],
  ["trim", "Hapus spasi di ujung"],
  ["reverse", "Balik urutan"],
  ["shuffle", "Acak urutan"],
  ["number", "Beri nomor"],
];

const TIDY_OPS: [TidyOp | "reverse", string, string][] = [
  ["spaces", "Rapikan spasi", "Spasi dobel jadi satu, baris kosong berlebih dibuang."],
  ["joinLines", "Gabung baris terpotong", "Untuk teks hasil copy dari PDF. Paragraf tetap terpisah."],
  ["stripHtml", "Buang tag HTML", "Sisakan teksnya saja."],
  ["quotes", "Tanda kutip biasa", "Kutip miring, tanda pisah panjang, dan elipsis jadi karakter biasa."],
  ["invisible", "Hapus karakter tak terlihat", "Zero width space, BOM, dan sejenisnya."],
  ["tabs", "Tab jadi spasi", "Satu tab jadi dua spasi."],
  ["reverse", "Balik teks", "Dibaca dari belakang. Emoji tetap utuh."],
];

const SAMPLE = `Kopi susu gula aren jadi menu paling laris bulan ini.
Harga Rp18.000 per gelas, naik dari Rp15.000 tahun lalu.

Pesan lewat WhatsApp atau email ke order@contoh.id.`;

export default function TextToolkitPage() {
  const [tab, setTab] = useState<Tab>("hitung");
  const [text, setText] = useState(SAMPLE);
  const [prev, setPrev] = useState<string | null>(null);
  const [out, setOut] = useState<{ title: string; text: string } | null>(null);

  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    setOut(null);
    history.replaceState(null, "", `#${k}`);
  };

  const st = useMemo(() => stats(text), [text]);
  const hidden = useMemo(() => invisibleCount(text), [text]);

  const show = (title: string, result: string) => setOut({ title, text: result });
  const apply = () => {
    if (!out) return;
    setPrev(text);
    setText(out.text);
    setOut(null);
  };

  return (
    <ToolLayout title="Text Toolkit">
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="tt-input" className="text-sm text-muted">
              Teks kamu (tidak disimpan, tidak dikirim ke mana pun)
            </label>
            <div className="flex gap-2">
              {prev !== null && (
                <button
                  onClick={() => {
                    setText(prev);
                    setPrev(null);
                  }}
                  className="btn-tool px-2.5 py-1 text-xs"
                >
                  <Undo2 size={13} /> Batalkan
                </button>
              )}
              <CopyButton text={text} label="Salin" />
              <button
                onClick={() => {
                  setPrev(text);
                  setText("");
                  setOut(null);
                }}
                className="btn-tool px-2.5 py-1 text-xs"
                aria-label="Kosongkan"
              >
                <Trash2 size={13} /> Kosongkan
              </button>
            </div>
          </div>
          <textarea
            id="tt-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            spellCheck={false}
            className="w-full rounded-lg border border-line bg-bg p-3 font-mono text-sm leading-relaxed focus:border-ink focus:outline-none"
          />
          <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
            {[
              ["Kata", st.words],
              ["Karakter", st.chars],
              ["Tanpa spasi", st.charsNoSpace],
              ["Kalimat", st.sentences],
              ["Paragraf", st.paragraphs],
              ["Baris", st.lines],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-surface px-2 py-2">
                <p className="text-lg font-bold tabular-nums">{fmtNum(Number(v))}</p>
                <p className="text-xs text-muted">{k}</p>
              </div>
            ))}
          </div>
          {hidden > 0 && (
            <p className="text-sm text-maroon">
              Ada {hidden} karakter tak terlihat di teks ini. Buka tab Karakter atau Rapikan untuk membuangnya.
            </p>
          )}
        </div>

        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih alat teks" />

        {tab === "hitung" && <Hitung text={text} />}

        {tab === "huruf" && (
          <div className="flex flex-wrap gap-2">
            {CASES.map(([k, label]) => (
              <button key={k} className="btn-tool" onClick={() => show(label, toCase(text, k))}>
                {label}
              </button>
            ))}
          </div>
        )}

        {tab === "baris" && (
          <div className="flex flex-wrap gap-2">
            {LINE_OPS.map(([k, label]) => (
              <button key={k} className="btn-tool" onClick={() => show(label, lineOp(text, k))}>
                {label}
              </button>
            ))}
          </div>
        )}

        {tab === "rapikan" && (
          <div className="grid gap-2 sm:grid-cols-2">
            {TIDY_OPS.map(([k, label, desc]) => (
              <button key={k} onClick={() => show(label, k === "reverse" ? reverseText(text) : tidy(text, k))} className="rounded-lg border border-line bg-surface p-3 text-left hover:border-ink">
                <span className="block font-medium">{label}</span>
                <span className="text-xs text-muted">{desc}</span>
              </button>
            ))}
          </div>
        )}

        {tab === "slug" && <Slug text={text} />}
        {tab === "lorem" && <Lorem onMake={(t) => show("Lorem ipsum", t)} />}
        {tab === "email" && <Email text={text} />}
        {tab === "karakter" && <Karakter text={text} onClean={() => show("Tanpa karakter tak terlihat", tidy(text, "invisible"))} />}

        {out && (
          <div className="space-y-2 rounded-xl border-2 border-ink bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Hasil: {out.title}</p>
              <div className="flex gap-2">
                <CopyButton text={out.text} label="Salin" />
                <button onClick={apply} className="btn-tool-solid px-3 py-1 text-xs">
                  <ArrowUp size={13} /> Pakai sebagai teks
                </button>
              </div>
            </div>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-bg p-3 font-mono text-sm">{out.text || "(kosong)"}</pre>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}

function Hitung({ text }: { text: string }) {
  const st = stats(text);
  const top = topWords(text);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-line bg-surface p-4 text-sm">
        <p className="mb-2 font-semibold">Perkiraan waktu</p>
        <p className="flex justify-between border-b border-line/70 py-1.5">
          <span className="text-muted">Dibaca (200 kata/menit)</span>
          <span>{minutesLabel(st.readMin)}</span>
        </p>
        <p className="flex justify-between py-1.5">
          <span className="text-muted">Dibacakan (130 kata/menit)</span>
          <span>{minutesLabel(st.speakMin)}</span>
        </p>
        <p className="mt-3 mb-2 font-semibold">Batas umum</p>
        {[
          ["Judul SEO (60)", 60],
          ["Deskripsi meta (160)", 160],
          ["Postingan X (280)", 280],
          ["Bio Instagram (150)", 150],
        ].map(([k, n]) => (
          <p key={k} className="flex justify-between border-b border-line/70 py-1.5 last:border-0">
            <span className="text-muted">{k}</span>
            <span className={st.chars > Number(n) ? "text-maroon" : ""}>{st.chars > Number(n) ? `lebih ${st.chars - Number(n)}` : `sisa ${Number(n) - st.chars}`}</span>
          </p>
        ))}
      </div>
      <div className="rounded-xl border border-line bg-surface p-4 text-sm">
        <p className="mb-2 font-semibold">Kata paling sering</p>
        {top.length === 0 ? (
          <p className="text-muted">Belum ada kata.</p>
        ) : (
          top.map(([w, n]) => (
            <p key={w} className="flex justify-between border-b border-line/70 py-1.5 last:border-0">
              <span>{w}</span>
              <span className="tabular-nums text-muted">{n}x</span>
            </p>
          ))
        )}
      </div>
    </div>
  );
}

function Slug({ text }: { text: string }) {
  const [sep, setSep] = useState("-");
  const lines = text.split("\n").filter((l) => l.trim());
  const result = lines.map((l) => slugify(l, sep)).join("\n");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Pemisah:</span>
        {["-", "_"].map((x) => (
          <button key={x} className={pill(sep === x)} onClick={() => setSep(x)}>
            {x === "-" ? "tanda hubung -" : "garis bawah _"}
          </button>
        ))}
        <span className="text-muted">Tiap baris jadi satu slug.</span>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-line bg-surface p-4">
        <pre className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-sm">{result || "(kosong)"}</pre>
        <CopyButton text={result} />
      </div>
    </div>
  );
}

function Lorem({ onMake }: { onMake: (t: string) => void }) {
  const [n, setN] = useState(3);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted">Jumlah paragraf:</span>
      {[1, 2, 3, 5, 10].map((x) => (
        <button key={x} className={pill(n === x)} onClick={() => setN(x)}>
          {x}
        </button>
      ))}
      <button className="btn-tool-solid" onClick={() => onMake(lorem(n))}>
        <TextQuote size={15} /> Buat teks
      </button>
    </div>
  );
}

function Email({ text }: { text: string }) {
  const found = extractEmails(text);
  // lines with an @ that the extractor did not accept are likely typos worth showing
  const suspicious = text
    .split(/[\s,;]+/)
    .filter((w) => w.includes("@") && !found.some((f) => w.toLowerCase().includes(f.toLowerCase())))
    .slice(0, 50);
  const all = [...found, ...suspicious];
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Semua alamat email di teks diambil dan dicek formatnya. Ini cuma cek penulisan, bukan cek apakah emailnya aktif.
      </p>
      {all.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Belum ada email di teks. Tempel daftar email di kotak atas.</p>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-line">
            {all.map((e) => {
              const p = emailProblem(e);
              const fix = !p && emailSuggestion(e);
              return (
                <div key={e} className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2 text-sm last:border-0">
                  <span className="break-all font-mono">{e}</span>
                  <span className={p || fix ? "text-maroon" : "text-term"}>{p ?? (fix ? `Salah ketik? ${fix}` : "Format benar")}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">{found.length} email unik.</span>
            <CopyButton text={found.join("\n")} label="Salin semua" />
          </div>
        </>
      )}
    </div>
  );
}

function Karakter({ text, onClean }: { text: string; onClean: () => void }) {
  const [onlyOdd, setOnlyOdd] = useState(false);
  const rows = useMemo(() => inspectChars(text), [text]);
  const shown = onlyOdd ? rows.filter((r) => r.flag === "invisible" || r.flag === "other" || (r.flag === "space" && r.char !== " " && r.char !== "\n")) : rows;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button className={pill(!onlyOdd)} onClick={() => setOnlyOdd(false)}>
          Semua
        </button>
        <button className={pill(onlyOdd)} onClick={() => setOnlyOdd(true)}>
          Yang tidak biasa saja
        </button>
        <button className="btn-tool px-3 py-1 text-xs" onClick={onClean}>
          <Eraser size={13} /> Hapus yang tak terlihat
        </button>
        {[...text].length > 500 && <span className="text-muted">Ditampilkan 500 karakter pertama.</span>}
      </div>
      <div className="max-h-96 overflow-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-surface text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-2">Karakter</th>
              <th className="px-3 py-2">Kode</th>
              <th className="px-3 py-2">UTF-8</th>
              <th className="px-3 py-2">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i} className={`border-t border-line ${r.flag === "invisible" ? "text-maroon" : ""}`}>
                <td className="px-3 py-1.5 font-mono">{r.flag === "invisible" || r.flag === "space" ? <span className="text-muted">·</span> : r.char}</td>
                <td className="px-3 py-1.5 font-mono">{r.code}</td>
                <td className="px-3 py-1.5 font-mono text-muted">{r.utf8}</td>
                <td className="px-3 py-1.5">{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="p-4 text-sm text-muted">Tidak ada karakter aneh.</p>}
      </div>
    </div>
  );
}
