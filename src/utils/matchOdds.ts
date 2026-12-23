export function parseMatchOdds(value: string): { line: number; adjustment: number } {
  const cleaned = value.trim().replace(/\s+/g, "");
  const parts = cleaned.match(/^(\d*)\(([+-]?\d+)\)$/)
    ?? cleaned.match(/^(\d+)([+-]\d+)?$/)
    ?? cleaned.match(/^()([+-]\d+)$/);
  if (!parts) throw new Error("ထည့်သွင်းထားသော တန်ဖိုး မမှန်ကန်ပါ။ ဥပမာ: 1(20), 1+20, -70, (-70)");
  const line = Number(parts[1] || 0);
  const adjustment = Number(parts[2] ?? 0);
  if (!Number.isSafeInteger(line) || !Number.isSafeInteger(adjustment)) throw new Error("ထည့်သွင်းထားသော တန်ဖိုး မမှန်ကန်ပါ။");
  return { line, adjustment };
}

export function formatMatchOdds(value: string): string {
  const { line, adjustment } = parseMatchOdds(value);
  return `${line}(${adjustment})`;
}
