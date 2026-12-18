"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Download, ImageDown, Link2, Loader2, Minus, Plus } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { downloadBlob, downloadText } from "@/lib/format";
import { MAX_SHARE_CHARS, TEMPLATES, decodeShare, encodeShare, shortError, svgSize } from "@/lib/diagram";

type Mermaid = typeof import("mermaid").default;
let mermaidPromise: Promise<Mermaid> | null = null;
const loadMermaid = () => (mermaidPromise ??= import("mermaid").then((m) => m.default));

const isDark = () => document.documentElement.classList.contains("dark");

export default function EditorDiagramPage() {
  const [code, setCode] = useLocalStorage("diagram-code", TEMPLATES[0].code as string);
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [dark, setDark] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [note, setNote] = useState("");
  const previewRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  // kode dari link berbagi (#k=...) menang atas simpanan lokal
  useEffect(() => {
    const m = location.hash.match(/^#k=(.+)$/);
    if (!m) return;
    const c = decodeShare(m[1]);
    if (c) setCode(c);
    history.replaceState(null, "", location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ikuti mode gelap situs
  useEffect(() => {
    setDark(isDark());
    const obs = new MutationObserver(() => setDark(isDark()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  // render dengan jeda kecil supaya tidak berat saat mengetik
  useEffect(() => {
    const id = ++seq.current;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const mermaid = await loadMermaid();
        // htmlLabels mati supaya SVG tanpa foreignObject dan bisa diekspor ke PNG
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: dark ? "dark" : "default", htmlLabels: false, flowchart: { htmlLabels: false } });
        const out = await mermaid.render(`dg${id}`, code);
        if (id !== seq.current) return;
        setSvg(out.svg);
        setError("");
      } catch (e) {
        if (id !== seq.current) return;
        setError(shortError(e instanceof Error ? e.message : String(e)));
        document.getElementById(`ddg${id}`)?.remove();
      } finally {
        if (id === seq.current) setBusy(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [code, dark]);

  const flash = (s: string) => {
    setNote(s);
    setTimeout(() => setNote(""), 2500);
  };

  const exportSvg = () => downloadText("diagram.svg", svg, "image/svg+xml");

  const exportPng = () => {
    const el = previewRef.current?.querySelector("svg");
    if (!el) return;
    const { w, h } = svgSize(el.getAttribute("viewBox"));
    const clone = el.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("width", String(w));
    clone.setAttribute("height", String(h));
    clone.removeAttribute("style");
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const c = document.createElement("canvas");
      c.width = w * scale;
      c.height = h * scale;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = bgRef.current ? getComputedStyle(bgRef.current).backgroundColor : "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      try {
        c.toBlob((b) => (b ? downloadBlob("diagram.png", b, "image/png") : flash("Gagal membuat PNG, pakai SVG saja.")), "image/png");
      } catch {
        flash("Diagram jenis ini tidak bisa jadi PNG, pakai SVG saja.");
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      flash("Gagal membuat PNG, pakai SVG saja.");
    };
    img.src = url;
  };

  const shareLink = async () => {
    if (code.length > MAX_SHARE_CHARS) return flash(`Kode terlalu panjang untuk link (maks ${MAX_SHARE_CHARS} karakter). Unduh SVG atau salin kodenya saja.`);
    const url = `${location.origin}${location.pathname}#k=${encodeShare(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      flash("Link disalin. Isi diagram ada di link itu sendiri, tidak disimpan di server.");
    } catch {
      flash("Browser menolak akses clipboard.");
    }
  };

  return (
    <ToolLayout title="Editor Diagram">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <span className="self-center text-sm text-muted">Contoh:</span>
          {TEMPLATES.map((t) => (
            <button key={t.id} onClick={() => setCode(t.code)} className={pill(code === t.code)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="dg-code" className="text-sm font-medium">
                Kode Mermaid
              </label>
              <CopyButton text={code} label="Salin kode" />
            </div>
            <textarea
              id="dg-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={18}
              className="w-full rounded-lg border border-line bg-bg p-3 font-mono text-sm leading-relaxed focus:border-ink focus:outline-none"
            />
            {error && (
              <div className="flex gap-2 rounded-lg border border-maroon p-3 text-sm text-maroon">
                <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
                <pre className="min-w-0 whitespace-pre-wrap font-mono text-xs">{error}</pre>
              </div>
            )}
            <p className="text-xs text-muted">
              Tersimpan otomatis di browser ini. Panduan sintaks lengkap ada di dokumentasi Mermaid (mermaid.js.org).
            </p>
          </div>

          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                Hasil {busy && <Loader2 size={14} className="animate-spin text-muted" />}
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.2).toFixed(1)))} className="btn-tool px-2" aria-label="Perkecil">
                  <Minus size={14} />
                </button>
                <span className="w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(1)))} className="btn-tool px-2" aria-label="Perbesar">
                  <Plus size={14} />
                </button>
              </div>
            </div>
            <div ref={bgRef} className={`min-h-80 overflow-auto rounded-lg border border-line bg-bg p-4 ${error ? "opacity-50" : ""}`}>
              {svg ? (
                <div ref={previewRef} style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }} className="[&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
              ) : (
                <p className="py-24 text-center text-sm text-muted">{busy ? "Memuat Mermaid..." : "Belum ada diagram."}</p>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={exportSvg} disabled={!svg || !!error} className="btn-tool">
                <Download size={15} /> SVG
              </button>
              <button onClick={exportPng} disabled={!svg || !!error} className="btn-tool">
                <ImageDown size={15} /> PNG
              </button>
              <button onClick={shareLink} className="btn-tool">
                <Link2 size={15} /> Link
              </button>
            </div>
            {note && <p className="text-sm text-muted">{note}</p>}
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}
