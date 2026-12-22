import { ChevronLeft, ChevronRight } from "lucide-react";

export const size = 100;

export default function Pager({ count, page, change }: { count: number; page: number; change: (page: number) => void }) {
  if (count <= size) return null;
  return <span className="slip-pager">
    <button aria-label="Previous page" disabled={!page} onClick={() => change(page - 1)}><ChevronLeft size={15} /></button>
    {page + 1} / {Math.ceil(count / size)}
    <button aria-label="Next page" disabled={(page + 1) * size >= count} onClick={() => change(page + 1)}><ChevronRight size={15} /></button>
  </span>;
}
