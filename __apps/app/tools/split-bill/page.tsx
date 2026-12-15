"use client";

import { useMemo } from "react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { Plus, Trash2, Receipt, Users, Send, RotateCcw } from "lucide-react";
import { fmtIDR } from "@/lib/format";
import { useLocalStorage } from "@/lib/useLocalStorage";

interface Item {
  id: number;
  name: string;
  price: string;
  qty: string;
  /** person ids sharing this item; empty = everyone */
  shared: number[];
}

interface Person {
  id: number;
  name: string;
}

interface BillState {
  mode: "even" | "items";
  items: Item[];
  people: Person[];
  tax: string;
  service: string;
  tip: string;
  discount: string;
  delivery: string;
}

const DEFAULT: BillState = {
  mode: "items",
  items: [
    { id: 1, name: "Ayam Goreng", price: "25000", qty: "2", shared: [1, 2] },
    { id: 2, name: "Es Teh", price: "8000", qty: "3", shared: [] },
    { id: 3, name: "Steak", price: "85000", qty: "1", shared: [3] },
  ],
  people: [
    { id: 1, name: "Alice" },
    { id: 2, name: "Bob" },
    { id: 3, name: "Charlie" },
  ],
  tax: "11",
  service: "5",
  tip: "0",
  discount: "",
  delivery: "",
};

const TIP_PRESETS = ["0", "5", "10", "15"];
const num = (s: string) => parseFloat(s) || 0;
const inputCls =
  "bg-bg border border-line rounded-lg px-3 py-2 text-sm text-soft focus:outline-none focus:border-ink";

export default function SplitBillPage() {
  const [bill, setBill] = useLocalStorage<BillState>("split-bill", DEFAULT);
  const { mode, items, people } = bill;
  const set = (patch: Partial<BillState>) => setBill((b) => ({ ...b, ...patch }));

  const nextId = (list: { id: number }[]) => list.reduce((m, x) => Math.max(m, x.id), 0) + 1;

  const addItem = () => set({ items: [...items, { id: nextId(items), name: "", price: "", qty: "1", shared: [] }] });
  const removeItem = (id: number) => set({ items: items.filter((i) => i.id !== id) });
  const updateItem = (id: number, patch: Partial<Item>) =>
    set({ items: items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  const toggleShare = (item: Item, pid: number) => {
    // empty list means "everyone" - expand it before toggling
    const current = item.shared.length ? item.shared : people.map((p) => p.id);
    const next = current.includes(pid) ? current.filter((x) => x !== pid) : [...current, pid];
    updateItem(item.id, { shared: next.length === people.length ? [] : next });
  };

  const addPerson = () => {
    const id = nextId(people);
    set({ people: [...people, { id, name: `Orang ${id}` }] });
  };
  const removePerson = (id: number) =>
    set({
      people: people.filter((p) => p.id !== id),
      items: items.map((i) => ({ ...i, shared: i.shared.filter((x) => x !== id) })),
    });
  const updatePerson = (id: number, name: string) =>
    set({ people: people.map((p) => (p.id === id ? { ...p, name } : p)) });

  const calc = useMemo(() => {
    const lineTotal = (i: Item) => num(i.price) * (num(i.qty) || 1);
    const subtotal = items.reduce((a, i) => a + lineTotal(i), 0);
    const discount = Math.min(num(bill.discount), subtotal);
    const afterDiscount = subtotal - discount;
    const service = (afterDiscount * num(bill.service)) / 100;
    // PPN di restoran umumnya dihitung dari (subtotal + service)
    const tax = ((afterDiscount + service) * num(bill.tax)) / 100;
    const tip = (afterDiscount * num(bill.tip)) / 100;
    const delivery = num(bill.delivery);
    const total = afterDiscount + service + tax + tip + delivery;

    // Each person's share of the item subtotal
    const base = new Map<number, number>(people.map((p) => [p.id, 0]));
    const unassigned: string[] = [];
    if (mode === "even" || people.length === 0) {
      people.forEach((p) => base.set(p.id, subtotal / Math.max(people.length, 1)));
    } else {
      for (const i of items) {
        const who = (i.shared.length ? i.shared : people.map((p) => p.id)).filter((id) => base.has(id));
        if (who.length === 0) {
          unassigned.push(i.name || "item tanpa nama");
          continue;
        }
        const each = lineTotal(i) / who.length;
        who.forEach((id) => base.set(id, (base.get(id) ?? 0) + each));
      }
    }

    // Extras (discount, service, tax, tip) proportional to base; delivery split evenly
    const perPerson = people.map((p) => {
      const b = base.get(p.id) ?? 0;
      const ratio = subtotal > 0 ? b / subtotal : 1 / Math.max(people.length, 1);
      const share = (afterDiscount + service + tax + tip) * ratio + delivery / Math.max(people.length, 1);
      return { ...p, base: b, total: share };
    });

    return { subtotal, discount, service, tax, tip, delivery, total, perPerson, unassigned };
  }, [items, people, mode, bill.discount, bill.service, bill.tax, bill.tip, bill.delivery]);

  const summaryText = useMemo(() => {
    const lines = [
      "*Split Bill*",
      ...calc.perPerson.map((p) => `- ${p.name || "?"}: ${fmtIDR(Math.ceil(p.total))}`),
      `Total: ${fmtIDR(calc.total)}`,
    ];
    return lines.join("\n");
  }, [calc]);

  return (
    <ToolLayout title="Split Bill Calculator" description="Bagi tagihan rata atau per item, lengkap dengan PPN, service, diskon, dan ongkir.">
      {/* Mode switch */}
      <div className="flex flex-wrap items-center gap-2 mb-5 text-xs">
        {(["items", "even"] as const).map((m) => (
          <button
            key={m}
            onClick={() => set({ mode: m })}
            className={`px-3 py-1.5 border border-ink transition-colors ${mode === m ? "bg-ink text-bg" : "hover:bg-ink hover:text-bg"}`}
          >
            {m === "items" ? "Per item" : "Bagi rata"}
          </button>
        ))}
        <button
          onClick={() => setBill(DEFAULT)}
          className="ml-auto inline-flex items-center gap-1.5 text-muted hover:text-maroon transition-colors"
        >
          <RotateCcw size={12} /> Reset
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-6">
        <div className="space-y-5">
          {/* People */}
          <div className="bg-surface rounded-xl p-5 border border-line">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-soft flex items-center gap-2">
                <Users size={16} /> Orang ({people.length})
              </h2>
              <button onClick={addPerson} className="flex items-center gap-1 text-xs hover:text-maroon transition-colors">
                <Plus size={14} /> Tambah
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {people.map((p) => (
                <div key={p.id} className="flex items-center gap-1 bg-bg border border-line rounded-full pl-3 pr-1.5 py-1">
                  <input
                    aria-label="Nama orang"
                    className="text-sm text-soft bg-transparent focus:outline-none w-20"
                    value={p.name}
                    onChange={(e) => updatePerson(p.id, e.target.value)}
                  />
                  <button
                    onClick={() => removePerson(p.id)}
                    aria-label={`Hapus ${p.name}`}
                    className="text-muted hover:text-red-400 transition-colors ml-1"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Items */}
          <div className="bg-surface rounded-xl p-5 border border-line">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-soft flex items-center gap-2">
                <Receipt size={16} /> Daftar Item
              </h2>
              <button onClick={addItem} className="flex items-center gap-1 text-xs hover:text-maroon transition-colors">
                <Plus size={14} /> Tambah
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item) => {
                const who = item.shared.length ? item.shared : people.map((p) => p.id);
                return (
                  <div key={item.id} className="border-b border-line pb-3 last:border-b-0 last:pb-0">
                    <div className="grid grid-cols-[minmax(0,1fr)_6.5rem_3.5rem_1.5rem] gap-2 items-center">
                      <input
                        aria-label="Nama item"
                        className={inputCls}
                        value={item.name}
                        onChange={(e) => updateItem(item.id, { name: e.target.value })}
                        placeholder="Nama item"
                      />
                      <input
                        aria-label="Harga"
                        inputMode="numeric"
                        className={`${inputCls} text-right`}
                        value={item.price}
                        onChange={(e) => updateItem(item.id, { price: e.target.value.replace(/\D/g, "") })}
                        placeholder="Harga"
                      />
                      <input
                        aria-label="Jumlah"
                        type="number"
                        min="1"
                        className={`${inputCls} text-center px-1`}
                        value={item.qty}
                        onChange={(e) => updateItem(item.id, { qty: e.target.value })}
                      />
                      <button
                        onClick={() => removeItem(item.id)}
                        aria-label="Hapus item"
                        className="flex items-center justify-center text-muted hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    {mode === "items" && people.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] text-muted mr-1">
                          {item.shared.length === 0 ? "semua" : `${who.length} orang`}:
                        </span>
                        {people.map((p) => {
                          const on = who.includes(p.id);
                          return (
                            <button
                              key={p.id}
                              onClick={() => toggleShare(item, p.id)}
                              aria-pressed={on}
                              className={`px-2 py-0.5 text-[11px] border transition-colors ${
                                on ? "bg-ink text-bg border-ink" : "border-line text-muted hover:border-ink"
                              }`}
                            >
                              {p.name || "?"}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Extras */}
          <div className="bg-surface rounded-xl p-5 border border-line">
            <h2 className="font-semibold text-soft mb-4">Pajak, Service, Diskon</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                [
                  ["tax", "PPN (%)"],
                  ["service", "Service (%)"],
                  ["tip", "Tips (%)"],
                  ["discount", "Diskon (Rp)"],
                  ["delivery", "Ongkir (Rp)"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block">
                  <span className="text-xs text-muted mb-1 block">{label}</span>
                  <input
                    inputMode="decimal"
                    className={`${inputCls} w-full`}
                    value={bill[key]}
                    onChange={(e) => set({ [key]: e.target.value.replace(/[^\d.]/g, "") } as Partial<BillState>)}
                    placeholder="0"
                  />
                </label>
              ))}
            </div>
            <div className="flex gap-1 mt-3 flex-wrap items-center">
              <span className="text-xs text-muted mr-1">Tips cepat:</span>
              {TIP_PRESETS.map((t) => (
                <button
                  key={t}
                  onClick={() => set({ tip: t })}
                  className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                    bill.tip === t ? "bg-primary text-white border-primary" : "border-line text-muted hover:border-primary"
                  }`}
                >
                  {t}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-4 lg:sticky lg:top-20 self-start">
          <div className="bg-surface rounded-xl p-5 border border-line space-y-2 text-sm">
            <h2 className="font-semibold text-soft mb-1">Ringkasan</h2>
            {(
              [
                [`Subtotal (${items.length} item)`, calc.subtotal],
                ["Diskon", -calc.discount],
                [`Service ${bill.service || 0}%`, calc.service],
                [`PPN ${bill.tax || 0}%`, calc.tax],
                [`Tips ${bill.tip || 0}%`, calc.tip],
                ["Ongkir", calc.delivery],
              ] as const
            )
              .filter(([, v], i) => i === 0 || v !== 0)
              .map(([k, v]) => (
                <div key={k} className="flex justify-between text-muted">
                  <span>{k}</span>
                  <span className="text-soft tabular-nums">{fmtIDR(v)}</span>
                </div>
              ))}
            <div className="border-t border-ink pt-2 flex justify-between font-bold text-soft">
              <span>Total</span>
              <span className="tabular-nums">{fmtIDR(calc.total)}</span>
            </div>
            <p className="text-[11px] text-muted pt-1">PPN dihitung dari subtotal + service. Ongkir dibagi rata.</p>
          </div>

          {calc.unassigned.length > 0 && (
            <p className="border border-maroon text-maroon text-xs p-3">
              Belum ada yang ditandai untuk: {calc.unassigned.join(", ")}. Item ini tidak ikut terhitung per orang.
            </p>
          )}

          {people.length > 0 && (
            <div className="bg-surface rounded-xl p-5 border border-line">
              <h3 className="font-semibold text-soft mb-3 text-sm">Bayar per Orang</h3>
              <div className="space-y-2">
                {calc.perPerson.map((p) => (
                  <div key={p.id} className="flex items-center justify-between bg-bg rounded-lg px-4 py-2.5 border border-line">
                    <div className="min-w-0">
                      <p className="text-sm text-soft truncate">{p.name || "?"}</p>
                      {mode === "items" && <p className="text-[11px] text-muted tabular-nums">makanan {fmtIDR(p.base)}</p>}
                    </div>
                    <span className="text-base font-bold text-soft tabular-nums">{fmtIDR(Math.ceil(p.total))}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(summaryText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tool-solid py-2 px-3"
                >
                  <Send size={12} /> Kirim ke WA
                </a>
                <CopyButton text={summaryText} label="Salin teks" />
              </div>
              <p className="mt-2 text-[11px] text-muted">Dibulatkan ke atas per orang.</p>
            </div>
          )}
        </div>
      </div>
    </ToolLayout>
  );
}
