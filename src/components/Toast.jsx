import { useEffect, useEffectEvent } from "react";
import { CloseIcon } from "./Icons";

// One message at a time, announced politely. Toasts with actions stay until
// answered; plain ones leave on their own.
export default function Toast({ toast, onDismiss }) {
  const dismiss = useEffectEvent(() => onDismiss());

  useEffect(() => {
    if (!toast || toast.actions?.length) return undefined;
    const id = setTimeout(() => dismiss(), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast" data-tone={toast.tone}>
          <p className="toast__message">{toast.message}</p>
          {toast.actions?.map((action) => (
            <button key={action.label} type="button" className="toast__action" onClick={action.onClick}>
              {action.label}
            </button>
          ))}
          <button type="button" className="toast__close" onClick={onDismiss} aria-label="Dismiss">
            <CloseIcon size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
