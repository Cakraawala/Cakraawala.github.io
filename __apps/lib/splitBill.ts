/** Split-bill math: per-item sharing, proportional extras, even delivery. */

export interface Item {
  id: number;
  name: string;
  price: string;
  qty: string;
  /** person ids sharing this item; empty = everyone */
  shared: number[];
}

export interface Person {
  id: number;
  name: string;
}

export interface BillState {
  mode: "even" | "items";
  items: Item[];
  people: Person[];
  tax: string;
  service: string;
  tip: string;
  discount: string;
  delivery: string;
}

export const DEFAULT: BillState = {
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

export const num = (s: string) => parseFloat(s) || 0;

export function computeBill(bill: BillState) {
  const { mode, items, people } = bill;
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
}
