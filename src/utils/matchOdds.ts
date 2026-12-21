export function formatMatchOdds(value: string): string {
  const cleaned = value.trim().replace(/\s+/g, "");
  const parts = cleaned.match(/^(\d+)\(([+-]?\d+)\)$/) ?? cleaned.match(/^(\d+)([+-]\d+)?$/);
  if (!parts) throw new Error("ထည့်သွင်းထားသော တန်ဖိုး မမှန်ကန်ပါ။ ဥပမာ: 1(20), 1+20, 2-50");
  const line = Number(parts[1]);
  const adjustment = Number(parts[2] ?? 0);
  if (!Number.isSafeInteger(line) || !Number.isSafeInteger(adjustment)) throw new Error("ထည့်သွင်းထားသော တန်ဖိုး မမှန်ကန်ပါ။");
  return `${line}(${adjustment})`;
}
