import { useEffect, useRef } from "react";
import "../styles/save-confirmation.css";
import MessageHeading from "./MessageHeading";

export default function SaveConfirmation({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const confirmationRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = confirmationRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={confirmationRef} className="save-confirmation" data-tone="success" role="alertdialog" aria-labelledby="save-title" aria-describedby="save-message"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onDismiss(); }}>
    <MessageHeading tone="success" id="save-title" />
    <p id="save-message">{message}</p>
    <div className="confirmation-actions"><button className="message-primary" type="button" autoFocus onClick={onDismiss}>OK</button></div>
  </dialog>;
}
