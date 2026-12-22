import { useLayoutEffect, useRef } from "react";
import ResizableTableHeader from "../common/ResizableTableHeader";
import { useResizableColumns } from "../../hooks/useResizableColumns";
import { ArrowBigDown, ArrowBigUp } from "lucide-react";
import type { TemporarySaleItem } from "../../types/sales";
import type { Match } from "../../types/match";
import { useMemo } from "react";

export default function SalesItemsTable({ items, matches, selectedId, onSelect, onRemove }: {
  items: TemporarySaleItem[]; matches: Match[]; selectedId: string | null; onSelect: (id: string) => void; onRemove: (id: string) => void;
}) {
  const scores = useMemo(() => new Map(matches.map(match => [match.id, `${match.homeGoals ?? 0}-${match.awayGoals ?? 0}`])), [matches]);
  const { tableRef, dragging, columnWidths, header } = useResizableColumns("euro_ui_sales_draft_columns_v1", ["3%", "10%", "26%", "17%", "4%", "9%", "6%", "10%", "7%", "8%"]);
  const selectedIndex = items.findIndex(item => item.id === selectedId);
  const page = selectedIndex >= 0 ? Math.floor(selectedIndex / 100) : 0;
  const visible = items.slice(page * 100, (page + 1) * 100);
  const selectedRow = useRef<HTMLTableRowElement>(null);
  useLayoutEffect(() => {
    selectedRow.current?.focus({ preventScroll: true });
  }, [selectedId]);
  return <div className="sales-items-panel">

    <div className="sales-table-scroll">
      <table ref={tableRef} data-resizing={dragging} className="sales-table sales-items-table resizable-table">
        <colgroup>{columnWidths.map((width, index) => <col key={index} style={{ width }} />)}</colgroup>
        <ResizableTableHeader resize={header} columns={["", "Type", "Match", "Team", "...", "Unit", "Odd", "HDP", "Curr...", "Dis..."].map((label, index) => ({ label, title: index === 8 ? "Current score" : index === 9 ? "Commission / Discount (%)" : label }))} />
        <tbody>{visible.map(item => <tr key={item.id}
          ref={item.id === selectedId ? selectedRow : null}
          tabIndex={item.id === selectedId ? 0 : -1}
          className={item.id === selectedId ? "sales-item-selected" : ""}
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            onSelect(item.id);
          }}
          onKeyDown={event => {
            if (event.key !== "Delete" || event.repeat || event.nativeEvent.isComposing ||
                event.target !== event.currentTarget || item.id !== selectedId) return;
            event.preventDefault();
            onRemove(item.id);
          }}
          title={`ပေးငွေ: ${item.payment.toFixed(2)}`}>
          <td className="sales-draft-row-control"><span className="sales-draft-indicator">{item.id === selectedId ? "▸" : ""}</span><button type="button" className="sales-remove-item" title="Remove entry" aria-label={`Remove ${item.teamName} temporary entry`} onClick={event => { event.stopPropagation(); onRemove(item.id); }}>×</button></td><td title={item.type === "Body" ? "ဘော်ဒီ" : "ဂိုးပေါင်း"}>{item.type === "Body" ? "ဘော်ဒီ" : "ဂိုးပေါင်း"}</td><td className="sales-draft-match-name" title={item.matchName}>{item.matchName}</td><td title={item.teamName}>{item.teamName}</td>
          <td className="sales-entry-direction" title={item.direction === "up" ? "Upper / Over" : "Lower / Under"}>{item.direction === "up" ? <ArrowBigUp className="sales-over-arrow" aria-label="Up" /> : <ArrowBigDown className="sales-under-arrow" aria-label="Down" />}</td>
          <td>{item.units}</td><td>{item.odd}</td><td title={item.type === "Body" ? "HDP" : "O/U"}>{item.hdp}</td><td>{scores.get(item.matchId) ?? item.score}</td><td title="Commission / Discount (%)">{item.commission.toFixed(2)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {items.length > 100 && <div className="sales-draft-pages"><button type="button" disabled={page === 0} onClick={() => onSelect(items[(page - 1) * 100].id)}>Previous</button><span>{page + 1} / {Math.ceil(items.length / 100)}</span><button type="button" disabled={(page + 1) * 100 >= items.length} onClick={() => onSelect(items[(page + 1) * 100].id)}>Next</button></div>}
    <div className="sales-items-total" style={{ gridTemplateColumns: columnWidths.join(" ") }}><span title="Total units">{items.reduce((sum, item) => sum + item.units, 0)}</span></div>
  </div>;
}




