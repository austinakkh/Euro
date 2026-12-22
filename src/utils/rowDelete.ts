/** Allow row deletion from child controls, while preserving normal field editing. */
export function shouldDeleteRow(event: {
  key: string;
  repeat: boolean;
  nativeEvent: { isComposing: boolean };
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  target: EventTarget;
}) {
  if (event.key !== "Delete" || event.repeat || event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return false;
  return event.target instanceof Element && !event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
}
