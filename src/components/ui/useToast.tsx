import { ToastContainer, type ToastType, type ToastItem } from "./Toast";
// ─── Hook for managing toast state ────────────────────────────────────────────

import { useState, useCallback } from "react";

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((message: string, type: ToastType = "info") => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const Component = useCallback(
    () => <ToastContainer toasts={toasts} onDismiss={dismissToast} />,
    [toasts, dismissToast],
  );

  return {
    toasts,
    addToast,
    showToast: addToast,
    dismissToast,
    ToastContainer: Component,
    ToastComponent: <ToastContainer toasts={toasts} onDismiss={dismissToast} />,
  };
}
