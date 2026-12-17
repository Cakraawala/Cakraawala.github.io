"use client";

import { useMemo, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { ExternalLink, Plus, Trash2, Phone, Link2, Reply } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { normalizePhone } from "@/lib/phone";

type Mode = "link" | "template";
type ButtonType = "QUICK_REPLY" | "URL" | "PHONE_NUMBER";

interface TplButton {
  type: ButtonType;
  text: string;
  value: string; // url or phone
}

interface Template {
  name: string;
  language: string;
  category: "MARKETING" | "UTILITY" | "AUTHENTICATION";
  header: string;
  body: string;
  footer: string;
  samples: string[];
  buttons: TplButton[];
}

// Limits from WhatsApp Business message templates
const LIMIT = { header: 60, body: 1024, footer: 60, button: 25 };

const DEFAULT_TPL: Template = {
  name: "konfirmasi_pesanan",
  language: "id",
  category: "UTILITY",
  header: "Pesanan diterima",
  body: "Halo {{1}}, pesanan kamu nomor {{2}} sudah kami terima dan sedang dikemas. Estimasi tiba {{3}}.",
  footer: "Balas STOP untuk berhenti",
  samples: ["Budi", "INV-1024", "Jumat, 20 Des"],
  buttons: [
    { type: "URL", text: "Lacak pesanan", value: "https://contoh.com/lacak" },
    { type: "QUICK_REPLY", text: "Hubungi CS", value: "" },
  ],
};

/** WhatsApp text formatting preview: *bold*, _italic_, ~strike~, ```mono``` */
function WaText({ text }: { text: string }) {
  const parts = text.split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|```[^`]+```)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\*.+\*$/.test(p) ? <b key={i}>{p.slice(1, -1)}</b> :
        /^_.+_$/.test(p) ? <i key={i}>{p.slice(1, -1)}</i> :
        /^~.+~$/.test(p) ? <s key={i}>{p.slice(1, -1)}</s> :
        /^```[\s\S]+```$/.test(p) ? <code key={i} className="font-mono text-[0.9em]">{p.slice(3, -3)}</code> :
        <span key={i}>{p}</span>
      )}
    </>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  return <span className={`text-xs tabular-nums ${value.length > max ? "text-maroon font-semibold" : "text-muted"}`}>{value.length}/{max}</span>;
}

export default function WhatsAppLinkPage() {
  const [mode, setMode] = useState<Mode>("link");
  const [phone, setPhone] = useLocalStorage("wa-phone", "");
  const [message, setMessage] = useLocalStorage("wa-message", "Halo, saya mau tanya soal produk ini.");
  const [tpl, setTpl] = useLocalStorage<Template>("wa-template", DEFAULT_TPL);

  const normalized = normalizePhone(phone);
  const phoneValid = /^62\d{8,13}$/.test(normalized);
  const link = `https://wa.me/${phoneValid ? normalized : ""}${message ? `?text=${encodeURIComponent(message)}` : ""}`;

  const varCount = useMemo(() => {
    const nums = Array.from(tpl.body.matchAll(/\{\{(\d+)\}\}/g)).map((m) => Number(m[1]));
    return nums.length ? Math.max(...nums) : 0;
  }, [tpl.body]);

  const problems = useMemo(() => {
    const p: string[] = [];
    if (!/^[a-z0-9_]+$/.test(tpl.name)) p.push("Nama template hanya boleh huruf kecil, angka, dan garis bawah.");
    if (tpl.header.length > LIMIT.header) p.push(`Header maksimal ${LIMIT.header} karakter.`);
    if (tpl.body.length > LIMIT.body) p.push(`Body maksimal ${LIMIT.body} karakter.`);
    if (tpl.footer.length > LIMIT.footer) p.push(`Footer maksimal ${LIMIT.footer} karakter.`);
    const nums = Array.from(tpl.body.matchAll(/\{\{(\d+)\}\}/g)).map((m) => Number(m[1]));
    const expected = Array.from({ length: varCount }, (_, i) => i + 1);
    if (expected.some((x) => !nums.includes(x))) p.push("Variabel harus berurutan tanpa loncat ({{1}}, {{2}}, ...).");
    if (/^\s*\{\{\d+\}\}|\{\{\d+\}\}\s*[.!?]?\s*$/.test(tpl.body)) p.push("Body sebaiknya tidak diawali atau diakhiri variabel (sering ditolak Meta).");
    tpl.buttons.forEach((b, i) => {
      if (!b.text.trim()) p.push(`Tombol ${i + 1} belum ada teks.`);
      if (b.text.length > LIMIT.button) p.push(`Teks tombol ${i + 1} maksimal ${LIMIT.button} karakter.`);
      if (b.type === "URL" && !/^https:\/\//.test(b.value)) p.push(`Tombol ${i + 1}: URL harus diawali https://.`);
    });
    if (tpl.buttons.length > 10) p.push("Maksimal 10 tombol.");
    return p;
  }, [tpl, varCount]);

  const filledBody = tpl.body.replace(/\{\{(\d+)\}\}/g, (_, d) => tpl.samples[Number(d) - 1] || `{{${d}}}`);

  const json = useMemo(() => {
    const components: Record<string, unknown>[] = [];
    if (tpl.header) components.push({ type: "HEADER", format: "TEXT", text: tpl.header });
    components.push({
      type: "BODY",
      text: tpl.body,
      ...(varCount ? { example: { body_text: [Array.from({ length: varCount }, (_, i) => tpl.samples[i] || `contoh${i + 1}`)] } } : {}),
    });
    if (tpl.footer) components.push({ type: "FOOTER", text: tpl.footer });
    if (tpl.buttons.length)
      components.push({
        type: "BUTTONS",
        buttons: tpl.buttons.map((b) =>
          b.type === "URL" ? { type: "URL", text: b.text, url: b.value } : b.type === "PHONE_NUMBER" ? { type: "PHONE_NUMBER", text: b.text, phone_number: `+${normalizePhone(b.value)}` } : { type: "QUICK_REPLY", text: b.text }
        ),
      });
    return JSON.stringify({ name: tpl.name, language: tpl.language, category: tpl.category, components }, null, 2);
  }, [tpl, varCount]);

  const setT = (patch: Partial<Template>) => setTpl((t) => ({ ...t, ...patch }));
  const inputCls = "w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none";

  return (
    <ToolLayout title="WhatsApp Link & Template">
      <div className="mb-5 flex gap-2">
        {(["link", "template"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${mode === m ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink"}`}>
            {m === "link" ? "Link chat (wa.me)" : "Template WhatsApp Business"}
          </button>
        ))}
      </div>

      {mode === "link" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Nomor WhatsApp</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812-3456-7890" inputMode="tel" className={inputCls} />
              <span className={`text-xs ${phone && !phoneValid ? "text-maroon" : "text-muted"}`}>
                {phone ? (phoneValid ? `Dipakai: +${normalized}` : "Nomor belum valid (contoh: 0812xxxxxxxx)") : "Kosongkan kalau mau user memilih kontak sendiri."}
              </span>
            </label>
            <label className="block">
              <span className="mb-1 flex justify-between text-sm text-muted">
                Pesan awal <span className="text-xs">*tebal* _miring_ ~coret~</span>
              </span>
              <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={inputCls} />
            </label>
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-[#E5DDD5] p-5">
              <div className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-lg rounded-tr-none bg-[#DCF8C6] px-3 py-2 text-sm text-[#111] shadow-sm">
                <WaText text={message || "(tanpa pesan)"} />
              </div>
            </div>
            <div className="rounded-xl border-2 border-ink bg-surface p-4">
              <p className="mb-1 text-sm text-muted">Link</p>
              <p className="break-all font-mono text-sm">{link}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={link} label="Salin link" className="btn-tool" />
                <a href={link} target="_blank" rel="noopener noreferrer" className="btn-tool-solid">
                  <ExternalLink size={15} /> Coba buka
                </a>
              </div>
              <p className="mt-3 text-xs text-muted">Tempel di bio Instagram, tombol website, atau QR code. Pesan otomatis terisi saat dibuka.</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="sm:col-span-1">
                <span className="mb-1 block text-xs text-muted">Nama template</span>
                <input value={tpl.name} onChange={(e) => setT({ name: e.target.value })} className={`${inputCls} font-mono text-sm`} />
              </label>
              <label>
                <span className="mb-1 block text-xs text-muted">Kategori</span>
                <select value={tpl.category} onChange={(e) => setT({ category: e.target.value as Template["category"] })} className={inputCls}>
                  <option value="UTILITY">Utility</option>
                  <option value="MARKETING">Marketing</option>
                  <option value="AUTHENTICATION">Authentication</option>
                </select>
              </label>
              <label>
                <span className="mb-1 block text-xs text-muted">Bahasa</span>
                <select value={tpl.language} onChange={(e) => setT({ language: e.target.value })} className={inputCls}>
                  <option value="id">Indonesia (id)</option>
                  <option value="en_US">English (en_US)</option>
                </select>
              </label>
            </div>
            <label className="block">
              <span className="mb-1 flex justify-between text-sm text-muted">Header (opsional) <Counter value={tpl.header} max={LIMIT.header} /></span>
              <input value={tpl.header} onChange={(e) => setT({ header: e.target.value })} className={inputCls} />
            </label>
            <label className="block">
              <span className="mb-1 flex justify-between text-sm text-muted">Body, pakai {"{{1}}"} untuk variabel <Counter value={tpl.body} max={LIMIT.body} /></span>
              <textarea rows={5} value={tpl.body} onChange={(e) => setT({ body: e.target.value })} className={inputCls} />
            </label>
            {varCount > 0 && (
              <div className="grid gap-2 sm:grid-cols-3">
                {Array.from({ length: varCount }, (_, i) => (
                  <label key={i}>
                    <span className="mb-1 block text-xs text-muted">Contoh {`{{${i + 1}}}`}</span>
                    <input
                      value={tpl.samples[i] ?? ""}
                      onChange={(e) => {
                        const s = [...tpl.samples];
                        s[i] = e.target.value;
                        setT({ samples: s });
                      }}
                      className={inputCls}
                    />
                  </label>
                ))}
              </div>
            )}
            <label className="block">
              <span className="mb-1 flex justify-between text-sm text-muted">Footer (opsional) <Counter value={tpl.footer} max={LIMIT.footer} /></span>
              <input value={tpl.footer} onChange={(e) => setT({ footer: e.target.value })} className={inputCls} />
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm text-muted">Tombol</span>
                <button onClick={() => setT({ buttons: [...tpl.buttons, { type: "QUICK_REPLY", text: "", value: "" }] })} className="inline-flex items-center gap-1 text-sm hover:text-maroon">
                  <Plus size={15} /> Tambah
                </button>
              </div>
              <div className="space-y-2">
                {tpl.buttons.map((b, i) => (
                  <div key={i} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2rem] gap-2">
                    <select
                      value={b.type}
                      onChange={(e) => setT({ buttons: tpl.buttons.map((x, j) => (j === i ? { ...x, type: e.target.value as ButtonType } : x)) })}
                      className={`${inputCls} px-2 text-sm`}
                    >
                      <option value="QUICK_REPLY">Balas cepat</option>
                      <option value="URL">Buka URL</option>
                      <option value="PHONE_NUMBER">Telepon</option>
                    </select>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        value={b.text}
                        placeholder="Teks tombol"
                        onChange={(e) => setT({ buttons: tpl.buttons.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })}
                        className={`${inputCls} text-sm`}
                      />
                      {b.type !== "QUICK_REPLY" && (
                        <input
                          value={b.value}
                          placeholder={b.type === "URL" ? "https://..." : "0812..."}
                          onChange={(e) => setT({ buttons: tpl.buttons.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })}
                          className={`${inputCls} text-sm`}
                        />
                      )}
                    </div>
                    <button onClick={() => setT({ buttons: tpl.buttons.filter((_, j) => j !== i) })} aria-label="Hapus tombol" className="text-muted hover:text-maroon">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => setTpl(DEFAULT_TPL)} className="text-xs text-muted hover:text-maroon">Reset ke contoh</button>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-[#E5DDD5] p-5">
              <div className="max-w-[90%] rounded-lg rounded-tl-none bg-white text-sm text-[#111] shadow-sm">
                <div className="px-3 py-2">
                  {tpl.header && <p className="mb-1 font-bold">{tpl.header}</p>}
                  <p className="whitespace-pre-wrap"><WaText text={filledBody} /></p>
                  {tpl.footer && <p className="mt-1 text-xs text-[#667781]">{tpl.footer}</p>}
                </div>
                {tpl.buttons.map((b, i) => (
                  <div key={i} className="flex items-center justify-center gap-1.5 border-t border-[#E9EDEF] py-2 text-sm font-medium text-sky-700">
                    {b.type === "URL" ? <Link2 size={14} /> : b.type === "PHONE_NUMBER" ? <Phone size={14} /> : <Reply size={14} />}
                    {b.text || "..."}
                  </div>
                ))}
              </div>
            </div>

            {problems.length > 0 ? (
              <ul className="space-y-1 rounded-lg border border-maroon p-3 text-sm text-maroon">
                {problems.map((p) => <li key={p}>• {p}</li>)}
              </ul>
            ) : (
              <p className="rounded-lg border border-term p-3 text-sm text-term">Format template sudah sesuai batasan WhatsApp.</p>
            )}

            <div className="rounded-xl border border-line bg-surface p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold">JSON untuk Cloud API</span>
                <CopyButton text={json} label="Salin" />
              </div>
              <pre className="max-h-72 overflow-auto rounded-md bg-bg p-3 font-mono text-xs">{json}</pre>
              <p className="mt-2 text-xs text-muted">Kirim ke endpoint <code>/{"{WABA_ID}"}/message_templates</code>. Persetujuan tetap ditentukan Meta.</p>
            </div>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
