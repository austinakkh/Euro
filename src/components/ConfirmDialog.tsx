import { useEffect, useId, useRef } from "react";
import "../styles/save-confirmation.css";
import MessageHeading, { type MessageTone } from "./MessageHeading";

export default function ConfirmDialog({ message, onConfirm, onCancel, tone = "confirmation", error }: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  tone?: MessageTone;
  error?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const messageId = useId();
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={dialogRef} className="save-confirmation" data-tone={tone} role="alertdialog" aria-labelledby={messageId + "-title"} aria-describedby={messageId}
    onCancel={event => { event.preventDefault(); onCancel(); }}>
    <MessageHeading tone={tone} id={messageId + "-title"} />
    <p id={messageId}>{message}</p>
    {error && <p className="message-error" role="alert">{error}</p>}
    <div className="confirmation-actions">
      <button type="button" className="message-primary" onClick={onConfirm}>Yes</button>
      <button type="button" autoFocus onClick={onCancel}>No</button>
    </div>
  </dialog>;
}
