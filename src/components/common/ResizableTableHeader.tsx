import type { useResizableColumns } from "../../hooks/useResizableColumns";
import "../../styles/resizable-table.css";

type Header = { label: string; title?: string };
export default function ResizableTableHeader({ columns, resize }: {
  columns: Header[];
  resize: ReturnType<typeof useResizableColumns>["header"];
}) {
  return <thead><tr>{columns.map((column, index) => <th key={index} scope="col" title={column.title ?? column.label}>
    <span className="table-header-label">{column.label}</span>
    <span className="table-column-resizer" role="separator" aria-orientation="vertical" tabIndex={0}
      aria-label={`Resize ${column.title || column.label || `column ${index + 1}`}`}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={resize.widths ? Math.round(resize.widths[index]) : undefined}
      title="Drag column border to resize. Arrow keys adjust width."
      onPointerDown={event => resize.startResize(event, index)} onPointerMove={resize.moveResize}
      onPointerUp={resize.endResize} onPointerCancel={resize.endResize} onLostPointerCapture={resize.endResize}
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault(); event.stopPropagation();
          resize.nudge(index, (event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 1 : 8));
        }
      }} />
  </th>)}</tr></thead>;
}
