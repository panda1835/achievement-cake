import { useEffect } from "react";

type ToastProps = {
  message: string | null;
  onDismiss: () => void;
};

export function Toast({ message, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div className={`toast ${message ? "is-visible" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
