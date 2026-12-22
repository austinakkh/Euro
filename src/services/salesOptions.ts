export interface SalesOptions {
  printAfterSave: boolean;
  hideByTime: boolean;
}
const KEY = "euro_ui_sales_options_v1";
export function getSalesOptions(): SalesOptions {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (value && typeof value === "object") return {
      printAfterSave: "printAfterSave" in value && value.printAfterSave === true,
      hideByTime: "hideByTime" in value && value.hideByTime === true,
    };
  } catch { /* Optional preferences must not block Sale. */ }
  return { printAfterSave: false, hideByTime: false };
}
export function saveSalesOptions(options: SalesOptions) {
  try { localStorage.setItem(KEY, JSON.stringify(options)); } catch { /* Keep in-memory settings. */ }
}
