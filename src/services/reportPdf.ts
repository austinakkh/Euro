export interface ReportDocument {
  title: string;
  subtitle: string;
  columns: readonly string[];
  widths?: readonly number[];
  rows: string[][];
  summary?: { totals: string[]; paid: string; balance: string };
  detailPrint?: { total: string };
  tableFooter?: { totals: string[]; label: string };
}

// Keep browser-shaped Myanmar glyphs intact without embedding a font.
export async function reportPdf(report: ReportDocument, signal: AbortSignal) {
  const canvas = document.createElement("canvas");
  canvas.width = 1785;
  canvas.height = 2526;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx || !report.summary) throw new Error("Daily sales PDF unavailable.");
  const images: Blob[] = [];
  const perPage = 30;
  const pages = Math.max(1, Math.ceil(report.rows.length / perPage));
  const widths = [275, 218, 225, 230, 222, 187, 232];
  const left = 98;
  const top = 260;
  const height = 64;
  const ink = "#151515";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  function row(values: readonly string[], y: number, header = false, balance = false) {
    if (!ctx) return;
    let x = left;
    const merged = values.length === 2;
    values.forEach((value, i) => {
      const width = merged ? (i === 0 ? 1357 : 232) : widths[i];
      const centered = header || !i;
      ctx.strokeRect(x, y, width, height);
      ctx.fillStyle = balance && i === 1 ? "#b52626" : ink;
      ctx.font = header ? 'bold 28px "Myanmar Text", sans-serif' : '29px Arial, "Myanmar Text", sans-serif';
      ctx.textAlign = centered ? "center" : "right";
      ctx.fillText(value, x + (centered ? width / 2 : width - 10), y + height / 2, width - 18);
      x += width;
    });
  }
  await document.fonts.ready;
  for (let page = 0; page < pages; page++) {
    signal.throwIfAborted();
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.font = 'bold 41px "Myanmar Text", sans-serif';
    ctx.fillText(report.title, canvas.width / 2, 108);
    ctx.textAlign = "left";
    ctx.font = "bold 29px Arial, sans-serif";
    ctx.fillText(report.subtitle, left, 195);
    row(report.columns, top, true);
    const rows = report.rows.slice(page * perPage, (page + 1) * perPage);
    let y = top + height;
    for (const values of rows) {
      row(values, y);
      y += height;
    }
    if (page === pages - 1) {
      row(report.summary.totals, y);
      row(["ပေးငွေ", report.summary.paid], y + height);
      row(["ကျန်ငွေ", report.summary.balance], y + 2 * height, false, true);
    }
    images.push(await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PDF rendering failed.")), "image/jpeg", 0.92);
    }));
  }
  signal.throwIfAborted();
  return assemblePdf(images, canvas.width, canvas.height);
}

// A4 portrait. Each page owns one image and a short drawing stream.
// All syntax is ASCII so offsets count string bytes plus raw JPEG sizes.
function assemblePdf(images: Blob[], width: number, height: number) {
  const parts: BlobPart[] = [];
  const offsets = [0];
  let position = 0;
  function write(part: string | Blob) {
    parts.push(part);
    position += typeof part === "string" ? part.length : part.size;
  }
  function object(...body: (string | Blob)[]) {
    const id = offsets.length;
    offsets.push(position);
    write(id + " 0 obj\n");
    body.forEach(write);
    write("\nendobj\n");
  }
  write("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  const kids = images.map((_, i) => (3 + i * 3) + " 0 R").join(" ");
  object(`<< /Type /Pages /Count ${images.length} /Kids [${kids}] >>`);
  for (const image of images) {
    const id = offsets.length;
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${id + 1} 0 R /Resources << /XObject << /Img ${id + 2} 0 R >> >> >>`);
    const draw = "q 595 0 0 842 0 0 cm /Img Do Q\n";
    object(`<< /Length ${draw.length} >>\nstream\n${draw}endstream`);
    object(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>\nstream\n`, image, "\nendstream");
  }
  const start = position;
  write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const offset of offsets.slice(1)) write(String(offset).padStart(10, "0") + " 00000 n \n");
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
