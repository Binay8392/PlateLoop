import { useEffect, type ReactNode } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../../lib/utils';

type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  onDismiss: () => void;
  duration?: number; // ms, 0 = no auto-dismiss
}

const typeConfig: Record<ToastType, { icon: ReactNode; className: string }> = {
  success: {
    icon: <CheckCircle className="size-4 shrink-0 text-emerald-400" />,
    className: 'bg-gray-900 border-emerald-800 text-emerald-300',
  },
  error: {
    icon: <AlertCircle className="size-4 shrink-0 text-red-400" />,
    className: 'bg-gray-900 border-red-800 text-red-300',
  },
  info: {
    icon: <Info className="size-4 shrink-0 text-blue-400" />,
    className: 'bg-gray-900 border-blue-800 text-blue-300',
  },
};

export function Toast({ message, type = 'info', onDismiss, duration = 4000 }: ToastProps) {
  useEffect(() => {
    if (duration === 0) return;
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [onDismiss, duration]);

  const { icon, className } = typeConfig[type];

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 px-4 py-3 rounded-xl border shadow-2xl text-sm min-w-72 max-w-sm',
        className,
      )}
    >
      {icon}
      <span className="flex-1 leading-snug">{message}</span>
      <button
        onClick={onDismiss}
        className="p-0.5 rounded text-current opacity-60 hover:opacity-100 transition-opacity"
        aria-label="Dismiss notification"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}

// ─── Toast container (top-right of viewport) ──────────────────────────────────

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <Toast
          key={t.id}
          message={t.message}
          type={t.type}
          onDismiss={() => onDismiss(t.id)}
        />
      ))}
    </div>
  );
}

// ─── Hook for managing toast state ────────────────────────────────────────────

import { useState, useCallback } from 'react';

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const Component = useCallback(() => (
    <ToastContainer toasts={toasts} onDismiss={dismissToast} />
  ), [toasts, dismissToast]);

  return {
    toasts,
    addToast,
    showToast: addToast,
    dismissToast,
    ToastContainer: Component,
    ToastComponent: <ToastContainer toasts={toasts} onDismiss={dismissToast} />,
  };
}

