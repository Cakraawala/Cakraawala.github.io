/** Indonesian phone number helpers. */

/** 0812-3456-7890 / +62 812... / 62812... -> 6281234567890 */
export function normalizePhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d;
}
