import { useEffect, useRef, useState } from "react";
import type { ReportDocument } from "../../services/reportPdf";
import { detailPrintWidths } from "../../services/detailReportPrint";
import { paginateReportRows, type ReportPageRange } from "../../services/reportPagination";
import { formatIntegerReportAmount, formatReportCell } from "../../utils/reportAmounts";
import ReportCell from "./ReportCell";

function Paper({ report, start, end, heading, footer, measure = false, page, count }: {
  report: ReportDocument; start: number; end: number; heading: boolean; footer: boolean;
  measure?: boolean; page?: number; count?: number;
}) {
  const customer = !!report.tableFooter && report.columns.length === 6;
  return <article className={`report-paper${report.summary ? " daily-paper" : report.detailPrint ? " detail-paper" : customer ? " customer-paper" : report.tableFooter ? " win-lose-paper" : ""}${measure ? " report-measure" : ""}`}>
    {heading && <div className="report-document-heading"><h1>{report.title}</h1><p>{report.subtitle}</p></div>}
    <table className="report-table report-paper-table">
      {report.widths && <colgroup>{report.widths.map((width, i) => <col key={i} style={{ width: width + "%" }} />)}</colgroup>}
      {report.detailPrint && <colgroup>{detailPrintWidths.map((width, i) => <col key={i} style={{ width: `${width}%` }} />)}</colgroup>}
      {customer && <colgroup>{[5, 20, 18, 18, 18, 21].map((width, i) => <col key={i} style={{ width: `${width}%` }} />)}</colgroup>}
      <thead><tr>{report.columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
      <tbody data-report-rows>{report.rows.slice(start, end).map((row, i) => <tr key={start + i}>
        {row.map((cell, j) => <td key={j}><ReportCell column={report.columns[j]} value={cell} /></td>)}
      </tr>)}</tbody>
      {footer && report.summary && <tbody data-report-footer>
        <tr>{report.summary.totals.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
        <tr><td colSpan={report.columns.length - 1}>ပေးငွေ</td><td>{report.summary.paid}</td></tr>
        <tr><td colSpan={report.columns.length - 1}>ကျန်ငွေ</td><td className="daily-balance">{report.summary.balance}</td></tr>
      </tbody>}
      {footer && report.detailPrint && <tbody data-report-footer className="detail-print-footer">
        <tr><td colSpan={7}>စုစုပေါင်း</td><td className="detail-print-total">{formatIntegerReportAmount(report.detailPrint.total)}</td><td colSpan={3} /></tr>
        <tr><td colSpan={report.columns.length}>Report Footer</td></tr>
      </tbody>}
      {footer && report.tableFooter && <tbody data-report-footer className="report-table-footer">
        <tr><td colSpan={4} />{report.tableFooter.totals.slice(4).map((cell, index) => <td key={index}>{formatReportCell(report.columns[index + 4], cell)}</td>)}</tr>
        <tr><td colSpan={report.columns.length}>{report.tableFooter.label}</td></tr>
      </tbody>}
    </table>
    {footer && !report.summary && !report.detailPrint && !report.tableFooter && <footer data-report-footer>{report.rows.length} records</footer>}
    {!measure && <div className="report-page-number">{page} / {count}</div>}
  </article>;
}

export default function ReportPages({ report, zoom, onPageCount }: {
  report: ReportDocument; zoom: number; onPageCount: (count: number) => void;
}) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ report: ReportDocument; pages: ReportPageRange[] } | null>(null);
  const pages = layout?.report === report ? layout.pages : [];
  useEffect(() => {
    let cancelled = false;
    async function measure() {
      await document.fonts.ready;
      if (cancelled) return;
      const paper = measureRef.current?.querySelector<HTMLElement>("article");
      if (!paper) return;
      const style = getComputedStyle(paper);
      const contentHeight = paper.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - 18;
      const header = paper.querySelector("thead")!.getBoundingClientRect().height;
      const heading = paper.querySelector(".report-document-heading")!.getBoundingClientRect().height;
      const heights = Array.from(paper.querySelectorAll("[data-report-rows] > tr"), row => row.getBoundingClientRect().height);
      const footer = paper.querySelector("[data-report-footer]")?.getBoundingClientRect().height ?? 0;
      const next = paginateReportRows(heights, contentHeight - header - heading, contentHeight - header, footer);
      setLayout({ report, pages: next });
      onPageCount(next.length);
    }
    void measure();
    return () => { cancelled = true; };
  }, [report, onPageCount]);
  return <>
    {!pages.length && <div ref={measureRef} className="report-measure-container" aria-hidden="true">
      <Paper report={report} start={0} end={report.rows.length} heading footer measure />
    </div>}
    {!pages.length && <p role="status">Preparing pages...</p>}
    <div className="report-pages" style={{ zoom: zoom / 100 }}>
      {pages.map((range, index) => <Paper key={index} report={report} {...range} heading={index === 0} page={index + 1} count={pages.length} />)}
    </div>
  </>;
}
