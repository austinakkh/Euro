import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

export function useResizableColumns(storageKey: string, defaults: (string | undefined)[], minimumWidths: number[] = []) {
  const tableRef = useRef<HTMLTableElement>(null);
  const [widths, setWidths] = useState<number[] | null>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const saved: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(saved) && saved.length === defaults.length && saved.every((width: unknown) => typeof width === "number" && Number.isFinite(width) && width > 0 && width <= 100)) {
        const values = saved as number[];
        const total = values.reduce((sum, value) => sum + value, 0);
        return values.map(value => value / total * 100);
      }
    } catch { /* Column preferences must not block data entry. */ }
    return null;
  });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ index: number; startX: number; initial: number[]; latest: number[] } | null>(null);
  const frameRef = useRef<number | null>(null);
  useEffect(() => () => { if (frameRef.current !== null) cancelAnimationFrame(frameRef.current); }, []);

  function measure() {
    return Array.from(tableRef.current?.tHead?.rows[0]?.cells ?? [], cell => cell.getBoundingClientRect().width);
  }
  function adjusted(initial: number[], index: number, delta: number) {
    if (initial.length < 2) return null;
    const neighbor = index === initial.length - 1 ? index - 1 : index + 1;
    const minimum = Math.min(minimumWidths[index] ?? 24, initial[index]);
    const neighborMinimum = Math.min(minimumWidths[neighbor] ?? 24, initial[neighbor]);
    const change = Math.max(minimum - initial[index], Math.min(delta, initial[neighbor] - neighborMinimum));
    const next = [...initial];
    next[index] += change; next[neighbor] -= change;
    const total = next.reduce((sum, width) => sum + width, 0);
    return next.map(width => width / total * 100);
  }
  function persist(next: number[]) {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* Resizing still works when preferences cannot be saved. */ }
  }
  function startResize(event: PointerEvent<HTMLElement>, index: number) {
    if (event.button !== 0) return;
    const initial = measure();
    if (initial.length !== defaults.length) return;
    event.preventDefault(); event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const total = initial.reduce((sum, width) => sum + width, 0);
    dragRef.current = { index, startX: event.clientX, initial, latest: initial.map(width => width / total * 100) };
    setDragging(true);
  }
  function moveResize(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    event.preventDefault();
    const next = adjusted(drag.initial, drag.index, event.clientX - drag.startX);
    if (!next) return;
    drag.latest = next;
    if (frameRef.current === null) frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      if (dragRef.current) setWidths(dragRef.current.latest);
    });
  }
  function endResize() {
    const drag = dragRef.current;
    if (!drag) return;
    if (frameRef.current !== null) { cancelAnimationFrame(frameRef.current); frameRef.current = null; }
    setWidths(drag.latest); persist(drag.latest);
    dragRef.current = null; setDragging(false);
  }
  function nudge(index: number, delta: number) {
    const next = adjusted(measure(), index, delta);
    if (next) { setWidths(next); persist(next); }
  }
  return { tableRef, dragging, columnWidths: widths ? widths.map(width => `${width}%`) : defaults, header: { widths, startResize, moveResize, endResize, nudge } };
}

