import { useEffect, useRef } from "react";
import "../styles/save-confirmation.css";

export default function SaveConfirmation({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const confirmationRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = confirmationRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={confirmationRef} className="save-confirmation" role="alertdialog" aria-labelledby="save-message"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onDismiss(); }}>
    <p id="save-message">{message}</p>
    <button type="button" autoFocus onClick={onDismiss}>OK</button>
  </dialog>;
}
