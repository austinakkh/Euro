export interface ReportPageRange { start: number; end: number; footer: boolean }

/** Use measured row heights so wrapped Myanmar names keep their full text. */
export function paginateReportRows(heights: number[], firstCapacity: number, capacity: number, footerHeight: number): ReportPageRange[] {
  const pages: ReportPageRange[] = [];
  let start = 0;
  let used = 0;
  let available = firstCapacity;
  for (let index = 0; index < heights.length; index++) {
    if (index > start && used + heights[index] > available) {
      pages.push({ start, end: index, footer: false });
      start = index;
      used = 0;
      available = capacity;
    }
    used += heights[index];
  }
  pages.push({ start, end: heights.length, footer: false });
  if (footerHeight > 0 && used + footerHeight > available) {
    // Keep at least the last data row with its totals whenever they fit together.
    const last = pages[pages.length - 1];
    let movedHeight = 0;
    let boundary = last.end;
    while (boundary > last.start + 1 && used - movedHeight + footerHeight > available &&
      movedHeight + heights[boundary - 1] + footerHeight <= capacity) {
      movedHeight += heights[--boundary];
    }
    if (boundary < last.end) {
      last.end = boundary;
      pages.push({ start: boundary, end: heights.length, footer: true });
    } else {
      pages.push({ start: heights.length, end: heights.length, footer: true });
    }
  } else {
    pages[pages.length - 1].footer = true;
  }
  return pages;
}
