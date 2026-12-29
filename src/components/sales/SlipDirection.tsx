import { ArrowBigDown, ArrowBigUp } from "lucide-react";

export default function SlipDirection({ direction }: { direction: "up" | "down" }) {
  return direction === "up"
    ? <ArrowBigUp aria-label="Up" color="#bc2323" fill="#ff6258" size={18} />
    : <ArrowBigDown aria-label="Down" color="#0752a5" fill="#42b5ff" size={18} />;
}
