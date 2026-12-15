/** Exact base conversion helpers (BigInt). */

export type Base = 2 | 8 | 10 | 16;

/** Parse digits in any base into a BigInt (exact, no 2^53 limit). */
export function parseBig(digits: string, base: Base): bigint {
  const b = BigInt(base);
  let n = BigInt(0);
  for (const ch of digits) n = n * b + BigInt(parseInt(ch, 16));
  return n;
}

/** Group digits from the right, e.g. 1011 0110. */
export const grouped = (s: string, size: number, sep = " ") => {
  const neg = s.startsWith("-");
  const body = neg ? s.slice(1) : s;
  const out: string[] = [];
  for (let i = body.length; i > 0; i -= size) out.unshift(body.slice(Math.max(0, i - size), i));
  return (neg ? "-" : "") + out.join(sep);
};
