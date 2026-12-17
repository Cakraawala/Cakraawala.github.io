"use client";
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { pill } from "@/components/CalcParts";
import { downloadBlob } from "@/lib/format";
import { checkBarcode, type BarFormat } from "@/lib/qr";

const FORMATS: [BarFormat, string, string][] = [
  ["CODE128", "CODE128", "Huruf dan angka bebas. Untuk kode barang, resi, nomor invoice."],
  ["EAN13", "EAN-13", "13 digit, barcode produk retail. Nomor resmi didapat dari GS1 Indonesia."],
  ["EAN8", "EAN-8", "8 digit, untuk kemasan kecil."],
  ["UPC", "UPC-A", "12 digit, standar Amerika."],
];

const loadBarcode = () => import("jsbarcode").then((m) => m.default);

export default function BarcodeMaker() {
  const [format, setFormat] = useState<BarFormat>("CODE128");
  const [value, setValue] = useState("BRG-0001");
  const [showText, setShowText] = useState(true);
  const [height, setHeight] = useState(80);
  const svgRef = useRef<SVGSVGElement>(null);
  const checked = checkBarcode(format, value);
  const ok = "value" in checked;

  // barcode bars are drawn black on white on purpose: scanners need that, in light and dark mode alike
  const opts = { format, height, displayValue: showText, margin: 12, background: "#ffffff", lineColor: "#000000", font: "monospace", fontSize: 18 };

  useEffect(() => {
    if (!ok || !svgRef.current) return;
    loadBarcode().then((JsBarcode) => svgRef.current && JsBarcode(svgRef.current, checked.value, opts));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- opts is rebuilt every render from these
  }, [ok && checked.value, format, height, showText]);

  const name = ok ? `barcode-${checked.value.replace(/[^\w-]+/g, "_")}` : "barcode";
  const saveSvg = () => svgRef.current && downloadBlob(`${name}.svg`, new Blob([new XMLSerializer().serializeToString(svgRef.current)], { type: "image/svg+xml" }));
  const savePng = async () => {
    if (!ok) return;
    const JsBarcode = await loadBarcode();
    const c = document.createElement("canvas");
    JsBarcode(c, checked.value, { ...opts, width: 4, height: height * 2, fontSize: 36, margin: 24 });
    c.toBlob((b) => b && downloadBlob(`${name}.png`, b), "image/png");
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap gap-2">
          {FORMATS.map(([k, l]) => (
            <button key={k} className={pill(format === k)} onClick={() => setFormat(k)}>
              {l}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">{FORMATS.find((f) => f[0] === format)![2]}</p>
        <label className="block">
          <span className="mb-1 block text-sm text-muted">Isi barcode</span>
          <input value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-2.5 font-mono focus:border-ink focus:outline-none" />
          {"error" in checked && <span className="mt-1 block text-xs text-maroon">{checked.error}</span>}
          {ok && checked.added && <span className="mt-1 block text-xs text-term">Digit cek {checked.value.slice(-1)} ditambahkan otomatis.</span>}
        </label>
        <label className="block">
          <span className="mb-1 flex justify-between text-sm text-muted">
            Tinggi <span className="tabular-nums">{height}</span>
          </span>
          <input type="range" min={30} max={160} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full accent-ink" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="accent-ink" checked={showText} onChange={(e) => setShowText(e.target.checked)} />
          Tampilkan angka di bawah barcode
        </label>
      </div>
      <div className="space-y-3">
        <div className="flex min-h-48 items-center justify-center overflow-x-auto rounded-xl border-2 border-ink bg-surface p-4">
          {ok ? <svg ref={svgRef} className="max-w-full" aria-label={`Barcode ${checked.value}`} /> : <p className="text-sm text-muted">Barcode muncul di sini.</p>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-tool-solid" disabled={!ok} onClick={savePng}>
            <Download size={15} /> PNG
          </button>
          <button className="btn-tool" disabled={!ok} onClick={saveSvg}>
            <Download size={15} /> SVG
          </button>
        </div>
      </div>
    </div>
  );
}
