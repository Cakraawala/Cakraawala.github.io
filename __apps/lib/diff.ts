/** Line, word and JSON diff for Diff Checker. Myers O(ND) on arrays. */

export type Op<T> = { type: "eq" | "del" | "add"; a?: T; b?: T };

/** Above this many edits the inputs are treated as completely replaced (keeps memory bounded). */
export const MAX_EDITS = 4000;

/** Shortest edit script between a and b, compared by key(). */
export function diffArrays<T>(a: T[], b: T[], key: (x: T) => string = String): Op<T>[] {
  const ka = a.map(key);
  const kb = b.map(key);
  // trim common prefix/suffix first: most real diffs are small edits in big files
  let start = 0;
  while (start < ka.length && start < kb.length && ka[start] === kb[start]) start++;
  let endA = ka.length;
  let endB = kb.length;
  while (endA > start && endB > start && ka[endA - 1] === kb[endB - 1]) {
    endA--;
    endB--;
  }
  const head: Op<T>[] = a.slice(0, start).map((x, i) => ({ type: "eq", a: x, b: b[i] }));
  const tail: Op<T>[] = a.slice(endA).map((x, i) => ({ type: "eq", a: x, b: b[endB + i] }));
  const A = ka.slice(start, endA);
  const B = kb.slice(start, endB);
  const N = A.length;
  const M = B.length;
  const mid: Op<T>[] = [];
  if (N === 0) B.forEach((_, j) => mid.push({ type: "add", b: b[start + j] }));
  else if (M === 0) A.forEach((_, i) => mid.push({ type: "del", a: a[start + i] }));
  else {
    const max = N + M;
    const off = max;
    const limit = Math.min(max, MAX_EDITS);
    const v = new Int32Array(2 * max + 2);
    // keep only the k-range each step can read, so memory grows with D^2, not D*(N+M)
    const trace: { lo: number; arr: Int32Array }[] = [];
    const at = (t: { lo: number; arr: Int32Array }, k: number) => t.arr[off + k - t.lo] ?? 0;
    let done = false;
    for (let d = 0; d <= limit && !done; d++) {
      trace.push({ lo: off - d - 1, arr: v.slice(Math.max(0, off - d - 1), off + d + 2) });
      if (off - d - 1 < 0) trace[trace.length - 1].lo = 0;
      for (let k = -d; k <= d; k += 2) {
        let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
        let y = x - k;
        while (x < N && y < M && A[x] === B[y]) {
          x++;
          y++;
        }
        v[off + k] = x;
        if (x >= N && y >= M) {
          done = true;
          break;
        }
      }
    }
    if (!done) {
      // too different to be worth an exact diff: show it as replaced
      A.forEach((_, i) => mid.push({ type: "del", a: a[start + i] }));
      B.forEach((_, j) => mid.push({ type: "add", b: b[start + j] }));
      return [...head, ...mid, ...tail];
    }
    // backtrack: trace[d] holds v as it was before step d
    let x = N;
    let y = M;
    const rev: Op<T>[] = [];
    for (let d = trace.length - 1; d >= 0; d--) {
      const vd = trace[d];
      const k = x - y;
      const prevK = k === -d || (k !== d && at(vd, k - 1) < at(vd, k + 1)) ? k + 1 : k - 1;
      const px = at(vd, prevK);
      const py = px - prevK;
      while (x > px && y > py) {
        rev.push({ type: "eq", a: a[start + x - 1], b: b[start + y - 1] });
        x--;
        y--;
      }
      if (d > 0) {
        if (x === px) rev.push({ type: "add", b: b[start + y - 1] });
        else rev.push({ type: "del", a: a[start + x - 1] });
      }
      x = px;
      y = py;
    }
    mid.push(...rev.reverse());
  }
  return [...head, ...mid, ...tail];
}

// ── Lines ────────────────────────────────────────────────────────────────

export interface LineOpts {
  ignoreCase?: boolean;
  /** collapse runs of spaces and trim line ends */
  ignoreSpace?: boolean;
}

export interface Line {
  no: number;
  text: string;
}

export interface Row {
  type: "eq" | "del" | "add" | "mod";
  left?: Line;
  right?: Line;
}

const lineKey = (o: LineOpts) => (l: Line) => {
  let t = l.text;
  if (o.ignoreSpace) t = t.replace(/\s+/g, " ").trim();
  if (o.ignoreCase) t = t.toLowerCase();
  return t;
};

const toLines = (s: string): Line[] => (s === "" ? [] : s.replace(/\r\n?/g, "\n").split("\n").map((text, i) => ({ no: i + 1, text })));

/**
 * Side-by-side rows. A run of deletions followed by additions is paired up as "mod"
 * rows (shown on one line with word highlights); leftovers stay del/add.
 */
export function diffLines(left: string, right: string, opts: LineOpts = {}): Row[] {
  const ops = diffArrays(toLines(left), toLines(right), lineKey(opts));
  const rows: Row[] = [];
  for (let i = 0; i < ops.length; ) {
    if (ops[i].type === "eq") {
      rows.push({ type: "eq", left: ops[i].a, right: ops[i].b });
      i++;
      continue;
    }
    const dels: Line[] = [];
    const adds: Line[] = [];
    while (i < ops.length && ops[i].type !== "eq") {
      if (ops[i].type === "del") dels.push(ops[i].a!);
      else adds.push(ops[i].b!);
      i++;
    }
    const n = Math.max(dels.length, adds.length);
    for (let j = 0; j < n; j++) {
      const l = dels[j];
      const r = adds[j];
      rows.push({ type: l && r ? "mod" : l ? "del" : "add", left: l, right: r });
    }
  }
  return rows;
}

export function summary(rows: Row[]) {
  let added = 0;
  let removed = 0;
  let changed = 0;
  for (const r of rows) {
    if (r.type === "add") added++;
    else if (r.type === "del") removed++;
    else if (r.type === "mod") changed++;
  }
  return { added, removed, changed, same: rows.length - added - removed - changed };
}

// ── Words inside a changed line ──────────────────────────────────────────

export type Piece = { text: string; type: "eq" | "del" | "add" };

const tokens = (s: string) => s.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];

/** Highlights for one modified line: left pieces (eq/del) and right pieces (eq/add). */
export function diffWords(a: string, b: string, opts: LineOpts = {}) {
  const key = (t: string) => (opts.ignoreCase ? t.toLowerCase() : t);
  const ops = diffArrays(tokens(a), tokens(b), key);
  const left: Piece[] = [];
  const right: Piece[] = [];
  const push = (arr: Piece[], text: string, type: Piece["type"]) => {
    const last = arr[arr.length - 1];
    if (last && last.type === type) last.text += text;
    else arr.push({ text, type });
  };
  for (const o of ops) {
    if (o.type === "eq") {
      push(left, o.a!, "eq");
      push(right, o.b!, "eq");
    } else if (o.type === "del") push(left, o.a!, "del");
    else push(right, o.b!, "add");
  }
  return { left, right };
}

// ── JSON ─────────────────────────────────────────────────────────────────

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

/** Stable pretty print with sorted keys, so key order does not show up as a change. */
export function canonicalJson(v: Json, sortKeys = true): string {
  const norm = (x: Json): Json => {
    if (Array.isArray(x)) return x.map(norm);
    if (x && typeof x === "object") {
      const keys = sortKeys ? Object.keys(x).sort() : Object.keys(x);
      return Object.fromEntries(keys.map((k) => [k, norm(x[k])]));
    }
    return x;
  };
  return JSON.stringify(norm(v), null, 2);
}

export interface JsonChange {
  path: string;
  kind: "added" | "removed" | "changed" | "type";
  before?: string;
  after?: string;
}

const show = (v: Json) => {
  const s = JSON.stringify(v);
  return s.length > 80 ? s.slice(0, 77) + "..." : s;
};
const typeOf = (v: Json) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
const child = (path: string, k: string | number) => (typeof k === "number" ? `${path}[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}["${k}"]`);

/** Structural changes by path ($.a.b[0]). Arrays compare by index. */
export function jsonChanges(a: Json, b: Json, path = "$", out: JsonChange[] = []): JsonChange[] {
  const ta = typeOf(a);
  const tb = typeOf(b);
  if (ta !== tb) {
    out.push({ path, kind: "type", before: `${ta} ${show(a)}`, after: `${tb} ${show(b)}` });
    return out;
  }
  if (ta === "array") {
    const x = a as Json[];
    const y = b as Json[];
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      if (i >= x.length) out.push({ path: child(path, i), kind: "added", after: show(y[i]) });
      else if (i >= y.length) out.push({ path: child(path, i), kind: "removed", before: show(x[i]) });
      else jsonChanges(x[i], y[i], child(path, i), out);
    }
  } else if (ta === "object") {
    const x = a as Record<string, Json>;
    const y = b as Record<string, Json>;
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (!(k in y)) out.push({ path: child(path, k), kind: "removed", before: show(x[k]) });
      else if (!(k in x)) out.push({ path: child(path, k), kind: "added", after: show(y[k]) });
      else jsonChanges(x[k], y[k], child(path, k), out);
    }
  } else if (a !== b) out.push({ path, kind: "changed", before: show(a), after: show(b) });
  return out;
}

/** Parse with a short Indonesian error, for the two JSON inputs. */
export function parseJson(s: string): { value: Json } | { error: string } {
  if (!s.trim()) return { error: "Kosong" };
  try {
    return { value: JSON.parse(s) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
