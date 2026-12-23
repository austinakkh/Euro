import { CircleCheck, CircleHelp, CircleAlert, TriangleAlert } from "lucide-react";

export type MessageTone = "confirmation" | "warning" | "danger" | "success";

export default function MessageHeading({ tone, id }: { tone: MessageTone; id?: string }) {
  const Icon = { confirmation: CircleHelp, warning: TriangleAlert, danger: CircleAlert, success: CircleCheck }[tone];
  const title = { confirmation: "အတည်ပြုရန်", warning: "သတိပြုရန်", danger: "သတိပေးချက်", success: "အောင်မြင်ပါသည်" }[tone];
  return <header className="message-heading" id={id}>
    <span className="message-icon"><Icon size={23} aria-hidden="true" /></span>
    <strong>{title}</strong>
  </header>;
}
